"""Ponto de configuração do Kaggle, sem login e sem segredo.

O Kaggle é o acesso de GPU que o Bruno preenche depois. Este módulo só
diz se as três variáveis estão preenchidas. Não chama a API, não grava
``kaggle.json`` e não devolve o valor da chave.
"""

from __future__ import annotations

import os
from pathlib import Path

VARIAVEIS = ("KAGGLE_USERNAME", "KAGGLE_KEY", "KAGGLE_KERNEL_SLUG")
EXEMPLO = Path(__file__).resolve().parent / ".env.example"


def ler_ponto_kaggle(ambiente: dict[str, str] | None = None) -> dict:
    origem = os.environ if ambiente is None else ambiente
    preenchidas = {
        nome: bool(str(origem.get(nome, "")).strip()) for nome in VARIAVEIS
    }
    return {
        "variaveis": list(VARIAVEIS),
        "preenchidas": preenchidas,
        "pronto_para_preencher": all(preenchidas.values()),
        "login_implementado": False,
        "acelerador": "cpu",
        "onde_roda": "este_workspace",
    }


def ler_env_exemplo(caminho: Path | None = None) -> dict[str, str]:
    arquivo = EXEMPLO if caminho is None else caminho
    valores: dict[str, str] = {}
    for linha in arquivo.read_text(encoding="utf-8").splitlines():
        texto = linha.strip()
        if not texto or texto.startswith("#") or "=" not in texto:
            continue
        chave, valor = texto.split("=", 1)
        valores[chave.strip()] = valor.strip()
    return valores
