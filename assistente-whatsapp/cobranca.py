"""Cobrança do Assistente WhatsApp no dia 8. Rascunho.

Planos: R$ 49 por jogo (até 40 min) ou R$ 149 por mês (4 jogos).
O bot não cobra, não manda Pix e não abre checkout.
Não grava banco. Não lê nem altera scout_subscriptions.
Não lê TRIAL_DURATION_DAYS. A conta do app continua 30 dias.
A experiência WhatsApp continua 7 dias.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from cota import CotaError, avaliar as avaliar_experiencia, experiencia_ate
from defaults import (
    APP_TRIAL_DIAS,
    BOT_COBRA,
    EXPERIENCIA_DIAS,
    NUMERO_HUMANO,
    NUMERO_HUMANO_WA,
    OFERTA_JOGO_BRL,
    OFERTA_MES_BRL,
    TEXTO_OFERTA,
)

CONTRATO_VERSAO = "scout21.whatsapp.cobranca.v1"
JOGO_MAX_S = 40 * 60
JOGOS_NO_MES = 4
MES_DIAS = 30
PLANOS_PUBLICOS = ("jogo", "mes")
PLANOS_FORA_DO_ANUNCIO = ("escolinha", "clube", "liga")
COBRANCA_ATIVA = False
STRIPE_LIVE = False
CHECKOUT_HABILITADO = False
PIX_HABILITADO = False
GRAVAR_BANCO = False

TEXTO_UPGRADE = (
    "Scout 21 Vídeo. Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, "
    "sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no "
    "(48) 99148-6176."
)


class CobrancaError(ValueError):
    pass


def _utc(momento: datetime) -> datetime:
    if momento.tzinfo is None:
        return momento.replace(tzinfo=timezone.utc)
    return momento.astimezone(timezone.utc)


def catalogo() -> dict:
    return {
        "versao": CONTRATO_VERSAO,
        "rascunho": True,
        "cobranca_ativa": COBRANCA_ATIVA,
        "bot_cobra": BOT_COBRA,
        "stripe_live": STRIPE_LIVE,
        "checkout": CHECKOUT_HABILITADO,
        "pix": PIX_HABILITADO,
        "gravar_banco": GRAVAR_BANCO,
        "experiencia_dias": EXPERIENCIA_DIAS,
        "app_trial_dias": APP_TRIAL_DIAS,
        "jogo_max_s": JOGO_MAX_S,
        "jogos_no_mes": JOGOS_NO_MES,
        "numero_humano": NUMERO_HUMANO,
        "numero_humano_wa": NUMERO_HUMANO_WA,
        "texto_oferta": TEXTO_OFERTA,
        "texto_upgrade": TEXTO_UPGRADE,
        "planos": [
            {
                "id": "experiencia",
                "preco_brl": 0,
                "jogos": 0,
                "clipes": 3,
                "anunciado": True,
            },
            {
                "id": "jogo",
                "preco_brl": OFERTA_JOGO_BRL,
                "jogos": 1,
                "duracao_max_s": JOGO_MAX_S,
                "anunciado": True,
            },
            {
                "id": "mes",
                "preco_brl": OFERTA_MES_BRL,
                "jogos": JOGOS_NO_MES,
                "duracao_max_s": JOGO_MAX_S,
                "anunciado": True,
            },
        ],
        "planos_fora_do_anuncio": list(PLANOS_FORA_DO_ANUNCIO),
        "scout_subscriptions": "intocado",
        "trial_duration_days": "intocado",
    }


def checkout_bloqueado() -> dict:
    """Qualquer pedido de pagamento neste rascunho é recusado. Sem Stripe."""

    if BOT_COBRA or COBRANCA_ATIVA or STRIPE_LIVE or CHECKOUT_HABILITADO:
        raise CobrancaError("rascunho não liga cobrança")
    return {
        "enabled": False,
        "status": 503,
        "motivo": "cobranca_desligada",
        "bot_cobra": False,
        "stripe_live": False,
        "checkout": False,
        "pix": False,
        "texto": TEXTO_UPGRADE,
        "numero_humano": NUMERO_HUMANO,
    }


def marcar_pago_rascunho(
    *,
    plano: str,
    agora: datetime,
    jogos_avulsos: int = 0,
) -> dict:
    """Estado em memória do que o Bruno marcaria como pago. Não persiste."""

    if plano not in PLANOS_PUBLICOS:
        raise CobrancaError("plano público é jogo ou mes")
    if jogos_avulsos < 0:
        raise CobrancaError("jogos avulsos não aceitam valor negativo")
    agora_utc = _utc(agora)
    direito = {
        "plano": plano,
        "marcado_pago": True,
        "jogos_avulsos_restantes": jogos_avulsos if plano == "jogo" else jogos_avulsos,
        "jogos_mes_usados": 0,
        "mes_ate": None,
        "gravar_banco": False,
    }
    if plano == "jogo":
        direito["jogos_avulsos_restantes"] = max(1, jogos_avulsos or 1)
    if plano == "mes":
        direito["mes_ate"] = (agora_utc + timedelta(days=MES_DIAS)).isoformat()
        direito["jogos_avulsos_restantes"] = jogos_avulsos
    return direito


def avaliar_acesso(
    *,
    opted_in_at: datetime | None,
    agora: datetime,
    autorizou_imagem: bool,
    clipes_prontos: int,
    gpu_usd_gasto: float,
    gpu_usd_estimado: float,
    duracao_s: float,
    job_falhou: bool = False,
    direito: dict | None = None,
    app_trial_ends_at: datetime | None = None,
) -> dict:
    """Decide se a análise pode rodar. App 30 dias nunca libera o WhatsApp."""

    if BOT_COBRA or COBRANCA_ATIVA:
        raise CobrancaError("o bot não cobra")
    if opted_in_at is None or not autorizou_imagem:
        base = avaliar_experiencia(
            opted_in_at=opted_in_at,
            agora=agora,
            autorizou_imagem=autorizou_imagem,
            clipes_prontos=clipes_prontos,
            gpu_usd_gasto=gpu_usd_gasto,
            gpu_usd_estimado=gpu_usd_estimado,
            duracao_s=duracao_s,
            job_falhou=job_falhou,
        )
        return _com_cobranca(base, modo=None, app_trial_ends_at=app_trial_ends_at)

    try:
        experiencia = avaliar_experiencia(
            opted_in_at=opted_in_at,
            agora=agora,
            autorizou_imagem=autorizou_imagem,
            clipes_prontos=clipes_prontos,
            gpu_usd_gasto=gpu_usd_gasto,
            gpu_usd_estimado=gpu_usd_estimado,
            duracao_s=duracao_s,
            job_falhou=job_falhou,
        )
    except CotaError as exc:
        raise CobrancaError(str(exc)) from exc

    if experiencia["permitido"]:
        return _com_cobranca(
            experiencia, modo="experiencia", app_trial_ends_at=app_trial_ends_at
        )

    pago = _avaliar_pago(
        agora=agora,
        duracao_s=duracao_s,
        direito=direito,
        job_falhou=job_falhou,
    )
    if pago is not None:
        pago["experiencia_ate"] = experiencia.get("experiencia_ate")
        return _com_cobranca(pago, modo=pago.get("modo"), app_trial_ends_at=app_trial_ends_at)

    motivo_exp = experiencia.get("motivo")
    if motivo_exp in {
        "dia_8",
        "cota_clipes",
        "teto_gpu",
        "jogo_fora_da_experiencia",
    }:
        fim = experiencia_ate(opted_in_at)
        motivo = "dia_8" if motivo_exp == "dia_8" else motivo_exp
        if motivo_exp == "jogo_fora_da_experiencia":
            motivo = "jogo_pago"
        return _com_cobranca(
            {
                "permitido": False,
                "motivo": motivo,
                "oferta": True,
                "texto": TEXTO_OFERTA,
                "experiencia_ate": fim.isoformat(),
                "clipes_restantes": experiencia.get("clipes_restantes"),
            },
            modo=None,
            app_trial_ends_at=app_trial_ends_at,
        )

    return _com_cobranca(
        experiencia, modo=None, app_trial_ends_at=app_trial_ends_at
    )


def _avaliar_pago(
    *,
    agora: datetime,
    duracao_s: float,
    direito: dict | None,
    job_falhou: bool,
) -> dict | None:
    if not direito or not direito.get("marcado_pago"):
        return None
    if duracao_s <= 0:
        return {
            "permitido": False,
            "motivo": "duracao_invalida",
            "oferta": False,
            "texto": "Duração tem que ser positiva.",
        }
    if duracao_s > JOGO_MAX_S:
        return {
            "permitido": False,
            "motivo": "jogo_acima_de_40_min",
            "oferta": False,
            "texto": "O plano cobre jogo de até 40 minutos.",
        }

    plano = direito.get("plano")
    avulsos = int(direito.get("jogos_avulsos_restantes") or 0)
    usados = int(direito.get("jogos_mes_usados") or 0)
    agora_utc = _utc(agora)

    if plano == "mes":
        mes_ate_raw = direito.get("mes_ate")
        mes_vigente = False
        if mes_ate_raw:
            mes_ate = datetime.fromisoformat(str(mes_ate_raw).replace("Z", "+00:00"))
            mes_vigente = agora_utc < _utc(mes_ate)
        if mes_vigente and usados < JOGOS_NO_MES:
            return {
                "permitido": True,
                "motivo": "plano_mes",
                "modo": "mes",
                "oferta": False,
                "texto": None,
                "consome_jogo": not job_falhou,
                "jogos_mes_restantes": JOGOS_NO_MES - usados - (0 if job_falhou else 1),
            }
        if avulsos > 0:
            return {
                "permitido": True,
                "motivo": "jogo_avulso",
                "modo": "jogo",
                "oferta": False,
                "texto": None,
                "consome_jogo": not job_falhou,
                "jogos_avulsos_restantes": avulsos - (0 if job_falhou else 1),
            }
        motivo = "mes_esgotado" if mes_vigente else "mes_vencido"
        return {
            "permitido": False,
            "motivo": motivo,
            "oferta": True,
            "texto": TEXTO_OFERTA,
        }

    if plano == "jogo" or avulsos > 0:
        if avulsos <= 0:
            return {
                "permitido": False,
                "motivo": "jogo_ja_usado",
                "oferta": True,
                "texto": TEXTO_OFERTA,
            }
        return {
            "permitido": True,
            "motivo": "plano_jogo",
            "modo": "jogo",
            "oferta": False,
            "texto": None,
            "consome_jogo": not job_falhou,
            "jogos_avulsos_restantes": avulsos - (0 if job_falhou else 1),
        }

    return None


def _com_cobranca(
    base: dict,
    *,
    modo: str | None,
    app_trial_ends_at: datetime | None,
) -> dict:
    saida = dict(base)
    saida["cobra"] = False
    saida["bot_cobra"] = False
    saida["checkout"] = False
    saida["pix"] = False
    saida["stripe_live"] = False
    saida["gravar_banco"] = False
    saida["rascunho"] = True
    saida["modo"] = modo
    saida["app_trial_dias"] = APP_TRIAL_DIAS
    saida["experiencia_dias"] = EXPERIENCIA_DIAS
    saida["app_trial_libera_whatsapp"] = False
    if app_trial_ends_at is not None:
        saida["app_trial_ends_at"] = _utc(app_trial_ends_at).isoformat()
    saida["scout_subscriptions"] = "intocado"
    return saida
