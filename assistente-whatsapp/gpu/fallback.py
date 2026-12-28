"""Fallback limpo quando o worker de GPU não responde.

Não inventa detecção, posse nem jogador. A análise fica marcada para
correr na CPU deste workspace, como a corrida do dia 5.
"""

from __future__ import annotations

TEXTO_FALLBACK = (
    "A GPU não respondeu. A análise segue na CPU deste workspace, "
    "sem inventar número. Nada foi cobrado e o clipe não conta na cota."
)


def aplicar_fallback(
    *,
    job_id: str,
    motivo: str,
    detalhe: str | None = None,
) -> dict:
    return {
        "job_id": job_id,
        "status": "fallback",
        "motivo": motivo,
        "detalhe": detalhe,
        "hardware": "cpu",
        "gpu": False,
        "kaggle_usado": False,
        "modal_usado": False,
        "consome_clipe": False,
        "gpu_usd": 0.0,
        "cobra": False,
        "texto": TEXTO_FALLBACK,
        "jogadores": [],
        "deteccoes": None,
        "inventou_numero": False,
    }
