"""Lê uma saída gravada e responde uma pergunta sobre ela.

A consulta usa o arquivo. Não reabre o vídeo e não recalcula a detecção.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from saida import carregar, csv_jogadores, csv_totais, render_tecnico, responder


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Consulta a saída gravada de uma análise.")
    parser.add_argument("arquivo", type=Path)
    parser.add_argument(
        "--chave",
        help="deteccoes, bola, rastreios, rastreios_por_cor, jogadores, estimativa, nao_medido, corte, hardware, morada, contrato_detector",
    )
    parser.add_argument(
        "--formato",
        choices=("tecnico", "csv"),
        default="tecnico",
        help="Folha do técnico, ou CSV com ; e célula vazia = não medido.",
    )
    args = parser.parse_args(argv)
    documento = carregar(args.arquivo)
    if args.chave:
        valor = responder(documento, args.chave)
        if isinstance(valor, (dict, list)):
            print(json.dumps(valor, ensure_ascii=False))
        else:
            print(valor)
        return 0
    if args.formato == "csv":
        sys.stdout.write(csv_totais(documento))
        sys.stdout.write("\n")
        sys.stdout.write(csv_jogadores(documento))
        return 0
    sys.stdout.write(render_tecnico(documento))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
