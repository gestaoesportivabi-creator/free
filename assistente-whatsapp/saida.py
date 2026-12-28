"""Saída consultável da análise.

Um JSON versionado é a morada do resultado. Célula vazia e campo ausente
significam não medido. Zero, quando um dia aparecer, significa medido e
igual a zero. Rastreio não é jogador.
"""

from __future__ import annotations

import json
from pathlib import Path

VERSAO = "scout21.assistente.saida.v1"
COLUNAS_JOGADOR = (
    "jogador",
    "numero",
    "time",
    "posse_s",
    "passes",
    "trocas",
    "desarmes",
    "disputas",
    "confianca",
)
ROTULOS_JOGADOR = {
    "jogador": "Jogador",
    "numero": "Número",
    "time": "Time",
    "posse_s": "Posse (s)",
    "passes": "Passes",
    "trocas": "Trocas",
    "desarmes": "Desarmes",
    "disputas": "Disputas",
    "confianca": "Confiança",
}
CORES = (
    ("escuro", "Camisa escura"),
    ("amarelo", "Camisa amarela"),
    ("incerto", "Cor incerta"),
)


def carregar(caminho: Path | str) -> dict:
    documento = json.loads(Path(caminho).read_text(encoding="utf-8"))
    validar(documento)
    return documento


def gravar(destino: Path | str, documento: dict) -> Path:
    validar(documento)
    arquivo = Path(destino)
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    arquivo.write_text(
        json.dumps(documento, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return arquivo


def validar(documento: dict) -> None:
    if documento.get("versao") != VERSAO:
        raise ValueError(f"versão esperada {VERSAO}")
    for chave in ("morada", "jogo", "execucao", "corte", "medido", "jogadores"):
        if chave not in documento:
            raise ValueError(f"falta {chave}")
    if not isinstance(documento["jogadores"], list):
        raise ValueError("jogadores tem que ser lista")
    if tuple(documento.get("colunas_jogador", ())) != COLUNAS_JOGADOR:
        raise ValueError("colunas do jogador diferentes do formato v1")

    medido = documento["medido"]
    rastreios = medido["rastreios"]
    if not isinstance(rastreios, int) or rastreios < 0:
        raise ValueError("rastreios tem que ser inteiro >= 0")
    deteccoes = medido["deteccoes"]
    if not isinstance(deteccoes, int) or deteccoes < 0:
        raise ValueError("deteccoes tem que ser inteiro >= 0")
    cores = medido["rastreios_por_cor"]
    if not isinstance(cores, dict) or not cores:
        raise ValueError("rastreios_por_cor vazio")
    soma = 0
    for nome, valor in cores.items():
        if not isinstance(nome, str) or not nome:
            raise ValueError("cor sem nome")
        if not isinstance(valor, int) or valor < 0:
            raise ValueError(f"contagem inválida para {nome}")
        soma += valor
    if soma != rastreios:
        raise ValueError("a soma das cores não fecha com os rastreios")

    nao_medido = set(documento.get("nao_medido") or [])
    estimativa = documento.get("estimativa") or {}
    if not isinstance(estimativa, dict):
        raise ValueError("estimativa tem que ser objeto")
    conflito = nao_medido & set(estimativa)
    if conflito:
        raise ValueError("campo não medido também entrou como estimativa")

    for jogador in documento["jogadores"]:
        if not isinstance(jogador, dict):
            raise ValueError("linha de jogador inválida")
        alheia = set(jogador) - set(COLUNAS_JOGADOR)
        if alheia:
            raise ValueError("coluna de jogador fora do formato v1")
        for coluna, valor in jogador.items():
            if coluna in nao_medido and valor not in (None, ""):
                raise ValueError(f"{coluna} está como não medido e veio preenchido")


def render_tecnico(documento: dict) -> str:
    medido = documento["medido"]
    cores = medido["rastreios_por_cor"]
    morada = documento["morada"]
    corte = documento["corte"]
    execucao = documento["execucao"]
    if execucao.get("hardware") == "cpu" and not execucao.get("gpu"):
        hardware = "CPU, sem GPU"
    else:
        hardware = str(execucao.get("hardware", ""))
    kaggle = "Kaggle não entrou." if not execucao.get("kaggle_usado") else "Kaggle entrou nesta corrida."

    linhas_totais = [
        ["Detecções", medido.get("deteccoes_texto", str(medido["deteccoes"])), "medido"],
        ["Bola nos quadros", str(medido["bola_nos_quadros"]), "medido"],
        ["Rastreios", str(medido["rastreios"]), "medido"],
    ]
    for chave, rotulo in CORES:
        if chave in cores:
            linhas_totais.append([rotulo, str(cores[chave]), "medido como rastreio"])

    cabecalho_jogador = [ROTULOS_JOGADOR[coluna] for coluna in COLUNAS_JOGADOR]
    if documento["jogadores"]:
        linhas_jogador = []
        for jogador in documento["jogadores"]:
            linha = []
            for coluna in COLUNAS_JOGADOR:
                valor = jogador.get(coluna)
                linha.append("" if valor in (None, "") else str(valor))
            linhas_jogador.append(linha)
    else:
        linhas_jogador = [[""] * len(COLUNAS_JOGADOR)]

    estimativa = documento.get("estimativa") or {}
    if estimativa:
        texto_estimativa = _tabela(
            ["Campo", "Valor", "Tipo"],
            [[chave, str(valor), "estimativa"] for chave, valor in estimativa.items()],
        )
    else:
        texto_estimativa = "Nenhuma nesta corrida."

    nao_medido = documento.get("nao_medido") or []
    texto_nao = ", ".join(nao_medido) if nao_medido else "Nada listado."

    partes = [
        f"# {documento['jogo']['rotulo']}",
        "",
        "## Onde está este resultado",
        "",
        f"Exemplo versionado: `{morada['exemplo_versionado']}`",
        f"Corridas deste workspace: `{morada['corridas']}`",
        "",
        "## Corrida",
        "",
        f"{hardware}. {kaggle}",
        "",
        "## Cortes",
        "",
        (
            f"{corte['trechos']} trechos de {corte['duracao_trecho_s'] // 60} min, "
            "por relógio. Esse corte pode cair no meio da fala. "
            "A fronteira de fala está proposta e este jogo não foi reprocessado."
            if corte.get("metodo_usado") == "relogio_fixo"
            else f"Método: {corte.get('metodo_usado')}."
        ),
        "",
        "## Totais",
        "",
        _tabela(["Medida", "Valor", "Tipo"], linhas_totais),
        "",
        "## Por jogador",
        "",
        _tabela(cabecalho_jogador, linhas_jogador),
        "",
        (
            f"Nenhuma linha de atleta. Os {medido['rastreios']} rastreios "
            "não foram reunidos em jogador."
            if not documento["jogadores"]
            else "Linhas só com o que a corrida mediu. Célula vazia não é zero."
        ),
        "",
        "## Estimativa",
        "",
        texto_estimativa,
        "",
        "## Não medido",
        "",
        texto_nao,
        "",
        documento.get("fonte", "").strip(),
    ]
    return "\n".join(partes).rstrip() + "\n"


def csv_jogadores(documento: dict) -> str:
    linhas = [";".join(COLUNAS_JOGADOR)]
    for jogador in documento["jogadores"]:
        celulas = []
        for coluna in COLUNAS_JOGADOR:
            valor = jogador.get(coluna)
            celulas.append("" if valor in (None, "") else _csv(valor))
        linhas.append(";".join(celulas))
    return "\n".join(linhas) + "\n"


def csv_totais(documento: dict) -> str:
    medido = documento["medido"]
    linhas = ["medida;valor;tipo", f"deteccoes;{medido['deteccoes']};medido"]
    linhas.append(f"bola_nos_quadros;{medido['bola_nos_quadros']};medido")
    linhas.append(f"rastreios;{medido['rastreios']};medido")
    for chave, _rotulo in CORES:
        if chave in medido["rastreios_por_cor"]:
            linhas.append(
                f"rastreios_{chave};{medido['rastreios_por_cor'][chave]};medido"
            )
    for campo in documento.get("nao_medido") or []:
        linhas.append(f"{campo};;nao_medido")
    if not (documento.get("estimativa") or {}):
        linhas.append("estimativa;;nenhuma")
    else:
        for chave, valor in documento["estimativa"].items():
            linhas.append(f"{chave};{_csv(valor)};estimativa")
    return "\n".join(linhas) + "\n"


def responder(documento: dict, chave: str):
    mapa = {
        "deteccoes": documento["medido"]["deteccoes"],
        "deteccoes_texto": documento["medido"].get("deteccoes_texto"),
        "bola": documento["medido"]["bola_nos_quadros"],
        "rastreios": documento["medido"]["rastreios"],
        "rastreios_por_cor": documento["medido"]["rastreios_por_cor"],
        "jogadores": documento["jogadores"],
        "estimativa": documento.get("estimativa") or {},
        "nao_medido": documento.get("nao_medido") or [],
        "corte": documento["corte"],
        "hardware": documento["execucao"],
        "morada": documento["morada"],
        "contrato_detector": documento.get("contrato_detector"),
    }
    if chave not in mapa:
        conhecidas = ", ".join(sorted(mapa))
        raise SystemExit(f"chave desconhecida: {chave}. Use: {conhecidas}")
    return mapa[chave]


def _tabela(cabecalhos: list[str], linhas: list[list[str]]) -> str:
    head = "| " + " | ".join(cabecalhos) + " |"
    separador = "| " + " | ".join("---" for _ in cabecalhos) + " |"
    corpo = ["| " + " | ".join(celula for celula in linha) + " |" for linha in linhas]
    return "\n".join([head, separador, *corpo])


def _csv(valor: object) -> str:
    texto = str(valor)
    if any(caractere in texto for caractere in ';"\n'):
        return '"' + texto.replace('"', '""') + '"'
    return texto
