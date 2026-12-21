"""Cota da experiência de 7 dias, só em memória.

Não grava banco, não cobra e não mexe em scout_subscriptions.
Job que falha não consome clipe. Teto de GPU é US$ 2 por telefone.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from defaults import (
    BOT_COBRA,
    CLIPE_MAX_S,
    CLIPES_MAX,
    EXPERIENCIA_DIAS,
    GPU_TETO_USD_POR_TELEFONE,
    TEXTO_OFERTA,
)


class CotaError(ValueError):
    pass


def _utc(momento: datetime) -> datetime:
    if momento.tzinfo is None:
        return momento.replace(tzinfo=timezone.utc)
    return momento.astimezone(timezone.utc)


def experiencia_ate(opted_in_at: datetime) -> datetime:
    return _utc(opted_in_at) + timedelta(days=EXPERIENCIA_DIAS)


def avaliar(
    *,
    opted_in_at: datetime | None,
    agora: datetime,
    autorizou_imagem: bool,
    clipes_prontos: int,
    gpu_usd_gasto: float,
    gpu_usd_estimado: float,
    duracao_s: float,
    job_falhou: bool = False,
) -> dict:
    """Decide se um clipe da experiência pode rodar.

    ``clipes_prontos`` conta só análises que chegaram a pronto.
    ``job_falhou`` descreve o job atual: se falhou, a cota não anda.
    """

    if BOT_COBRA:
        raise CotaError("o bot não cobra")
    if opted_in_at is None:
        return _recusa("sem_opt_in", "Sem o sim do opt-in não há análise.")
    if not autorizou_imagem:
        return _recusa(
            "sem_autorizacao_imagem",
            "Sem autorização de imagem, inclusive de menor, o job não nasce.",
        )
    if clipes_prontos < 0 or gpu_usd_gasto < 0 or gpu_usd_estimado < 0:
        raise CotaError("cota não aceita valor negativo")
    if duracao_s <= 0:
        return _recusa("duracao_invalida", "Duração tem que ser positiva.")
    if duracao_s < 5:
        return _recusa("clipe_curto", "Arquivo com menos de 5 segundos para na hora.")

    agora_utc = _utc(agora)
    fim = experiencia_ate(opted_in_at)
    estourou_prazo = agora_utc >= fim
    estourou_clipes = clipes_prontos >= CLIPES_MAX
    if estourou_prazo or estourou_clipes:
        motivo = "dia_8" if estourou_prazo else "cota_clipes"
        return {
            "permitido": False,
            "motivo": motivo,
            "oferta": True,
            "cobra": False,
            "texto": TEXTO_OFERTA,
            "experiencia_ate": fim.isoformat(),
            "clipes_restantes": max(0, CLIPES_MAX - clipes_prontos),
        }

    if duracao_s > CLIPE_MAX_S:
        return _recusa(
            "jogo_fora_da_experiencia",
            "Na experiência o teto é 60 segundos. Jogo de 40 min fica de fora.",
        )

    if gpu_usd_gasto + gpu_usd_estimado > GPU_TETO_USD_POR_TELEFONE + 1e-9:
        return {
            "permitido": False,
            "motivo": "teto_gpu",
            "oferta": True,
            "cobra": False,
            "texto": TEXTO_OFERTA,
            "experiencia_ate": fim.isoformat(),
            "clipes_restantes": CLIPES_MAX - clipes_prontos,
        }

    consome = 0 if job_falhou else 1
    return {
        "permitido": True,
        "motivo": "experiencia",
        "oferta": False,
        "cobra": False,
        "texto": None,
        "experiencia_ate": fim.isoformat(),
        "clipes_restantes": CLIPES_MAX - clipes_prontos - consome,
        "consome_clipe": not job_falhou,
    }


def _recusa(motivo: str, texto: str) -> dict:
    return {
        "permitido": False,
        "motivo": motivo,
        "oferta": False,
        "cobra": False,
        "texto": texto,
        "experiencia_ate": None,
        "clipes_restantes": None,
    }
