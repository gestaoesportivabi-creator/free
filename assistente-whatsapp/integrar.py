"""Liga o contrato scout21.detector.v1 à saída do assistente.

A conversão de números fica no conversor TypeScript do PR #39.
Este módulo não detecta jogador, não grava banco e não publica scout.
Passe, no MVP, sai da folha do técnico mesmo se o detector mandou contagem.
Rastreio não vira atleta.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

from defaults import defaults
from revisao import propor_publicacao
from saida import COLUNAS_JOGADOR, VERSAO as SAIDA_VERSAO

RAIZ = Path(__file__).resolve().parents[1]
BACKEND = RAIZ / "backend"
CONVERSOR = BACKEND / "scripts" / "detector-para-scout.ts"
INTEGRACAO_VERSAO = "scout21.assistente.integracao.v1"


class IntegracaoError(RuntimeError):
    pass


def _tsx() -> list[str]:
    local = BACKEND / "node_modules" / ".bin" / "tsx"
    if local.exists():
        return [str(local)]
    npx = shutil.which("npx")
    if npx:
        return [npx, "tsx"]
    raise IntegracaoError("tsx não encontrado; rode npm install no backend.")


def converter_detector(entrega: Path, destino: Path) -> dict:
    destino.mkdir(parents=True, exist_ok=True)
    comando = [*_tsx(), str(CONVERSOR), str(entrega), "--out", str(destino)]
    resultado = subprocess.run(
        comando,
        cwd=str(BACKEND),
        capture_output=True,
        text=True,
        check=False,
    )
    if resultado.returncode != 0:
        detalhe = (resultado.stderr or resultado.stdout or "").strip()
        raise IntegracaoError(detalhe or "conversor do detector falhou")
    stem = entrega.stem
    anotacao_path = destino / f"{stem}.anotacao.json"
    if not anotacao_path.exists():
        raise IntegracaoError(f"conversor não gravou {anotacao_path.name}")
    return json.loads(anotacao_path.read_text(encoding="utf-8"))


def folha_mvp(anotacao: dict) -> dict:
    """Folha do técnico: posse como estimativa, passe fora, track ≠ jogador."""

    avisos = list(anotacao.get("avisos") or [])
    avisos.append("Rastreio não é jogador. A tabela por atleta fica vazia até a identidade ser reunida.")
    avisos.append("Passe fora do MVP: a folha não mostra passe, mesmo se o detector mandou contagem.")

    estimativa: dict = {}
    nao_medido = [
        "jogador",
        "numero",
        "passes",
        "gols",
        "placar",
    ]
    tempo_bola = anotacao.get("tempo_bola_s")
    if tempo_bola is None:
        nao_medido.append("tempo_bola_s")
    else:
        estimativa["tempo_bola_s"] = tempo_bola

    times = []
    posse_completa = True
    for time in anotacao.get("times") or []:
        linha = {
            "time": time.get("time"),
            "n_tracks": time.get("n_tracks"),
            "posse_s": time.get("posse_s"),
            "posse_pct": time.get("posse_pct"),
            "trocas": time.get("trocas"),
            "desarmes": time.get("desarmes"),
            "disputas": time.get("disputas"),
            "passes": None,
        }
        if time.get("posse_s") is None or time.get("posse_pct") is None:
            posse_completa = False
        times.append(linha)

    if posse_completa and times:
        estimativa["posse"] = "estimativa"
        for linha in times:
            estimativa[f"posse_pct_{linha['time']}"] = linha["posse_pct"]
    else:
        nao_medido.append("posse_s")

    return {
        "colunas_jogador": list(COLUNAS_JOGADOR),
        "jogadores": [],
        "tracks_nao_sao_atletas": True,
        "n_tracks": len(anotacao.get("jogadores") or []),
        "times": times,
        "estimativa": estimativa,
        "nao_medido": nao_medido,
        "avisos": avisos,
        "passes_ocultos": True,
    }


def integrar(
    entrega: Path,
    destino: Path,
    *,
    jogo: dict | None = None,
    revisao: dict | None = None,
) -> dict:
    entrega = Path(entrega)
    destino = Path(destino)
    bruto = json.loads(entrega.read_text(encoding="utf-8"))
    if bruto.get("versao") != "scout21.detector.v1":
        raise IntegracaoError('versao deve ser "scout21.detector.v1"')

    copia = destino / "detector-entrega.v1.json"
    destino.mkdir(parents=True, exist_ok=True)
    if entrega.resolve() != copia.resolve():
        shutil.copyfile(entrega, copia)

    anotacao = converter_detector(copia, destino)
    folha = folha_mvp(anotacao)
    publicacao = propor_publicacao(anotacao, jogo, revisao or {"status": "pendente"})

    documento = {
        "versao": INTEGRACAO_VERSAO,
        "saida_versao": SAIDA_VERSAO,
        "defaults": defaults(),
        "contrato_detector": {
            "versao": "scout21.detector.v1",
            "pr": 39,
            "arquivo_entregue": True,
            "arquivo": "detector-entrega.v1.json",
        },
        "anotacao_versao": anotacao.get("versao"),
        "folha": folha,
        "revisao": {
            "status": (revisao or {}).get("status") or "pendente",
            "cor_confirmada": bool((revisao or {}).get("cor_confirmada")),
        },
        "publicacao": publicacao,
        "app": {
            "lineup": (anotacao.get("app") or {}).get("lineup"),
            "estatisticas": None,
        },
    }
    saida = destino / "integracao.v1.json"
    saida.write_text(json.dumps(documento, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return documento


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Converte a entrega do detector e prepara a revisão. Não grava banco."
    )
    parser.add_argument("entrega", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--jogo", type=Path, help="JSON do jogo atual, só para a proposta.")
    parser.add_argument(
        "--revisao",
        choices=("pendente", "aceito", "rejeitado"),
        default="pendente",
    )
    parser.add_argument("--cor-confirmada", action="store_true")
    args = parser.parse_args(argv)
    jogo = None
    if args.jogo:
        jogo = json.loads(args.jogo.read_text(encoding="utf-8"))
    try:
        documento = integrar(
            args.entrega,
            args.out,
            jogo=jogo,
            revisao={"status": args.revisao, "cor_confirmada": args.cor_confirmada},
        )
    except (IntegracaoError, OSError, json.JSONDecodeError) as erro:
        sys.stderr.write(f"{erro}\n")
        return 1
    sys.stdout.write(str(args.out / "integracao.v1.json") + "\n")
    sys.stdout.write(
        "publicacao_permitida="
        + ("sim" if documento["publicacao"]["permitido"] else "nao")
        + "\n"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
