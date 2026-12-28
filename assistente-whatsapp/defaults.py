"""Defaults do plano do PR #38, adotados neste MVP.

Não lê TRIAL_DURATION_DAYS e não altera a conta do app.
O robô não cobra. Cloud API fica em número novo; o 99148 segue humano.
"""

from __future__ import annotations

EXPERIENCIA_DIAS = 7
CLIPES_MAX = 3
CLIPE_MAX_S = 60
GPU_TETO_USD_POR_TELEFONE = 2.0
OFERTA_JOGO_BRL = 49
OFERTA_MES_BRL = 149
APP_TRIAL_DIAS = 30
OPT_IN_VERSAO = "wa-experiencia-7d-1"
BOT_COBRA = False
PASSES_NO_MVP = False
POSSESSION_SOURCE = "video"
CANAL_ROBO = "cloud_api_numero_novo"
NUMERO_HUMANO = "(48) 99148-6176"
NUMERO_HUMANO_WA = "5548991486176"

TEXTO_OPT_IN = (
    "A análise de vídeo pelo WhatsApp do Scout 21 é grátis por 7 dias, "
    "contados deste sim. Nesses 7 dias você pode enviar até 3 clipes, de no "
    "máximo 60 segundos cada. Não inclui jogo completo. No 8º dia, ou ao "
    "acabar os 3 clipes, a análise deixa de ser grátis: R$ 49 por jogo de até "
    "40 minutos, ou R$ 149 por mês com 4 jogos. Este chat não pede cartão e "
    "não cobra. Se você criar conta no site, o teste do aplicativo continua "
    "sendo de 30 dias, outro prazo, outro serviço. Ao continuar, você confirma "
    "que tem autorização para enviar a imagem destes atletas, inclusive menores."
)

TEXTO_OFERTA = (
    "Seus 7 dias de análise grátis no WhatsApp terminaram (ou a cota de 3 "
    "clipes acabou). Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, "
    "sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no "
    "(48) 99148-6176."
)


def defaults() -> dict:
    return {
        "experiencia_dias": EXPERIENCIA_DIAS,
        "clipes_max": CLIPES_MAX,
        "clipe_max_s": CLIPE_MAX_S,
        "gpu_teto_usd_por_telefone": GPU_TETO_USD_POR_TELEFONE,
        "oferta_jogo_brl": OFERTA_JOGO_BRL,
        "oferta_mes_brl": OFERTA_MES_BRL,
        "app_trial_dias": APP_TRIAL_DIAS,
        "opt_in_versao": OPT_IN_VERSAO,
        "bot_cobra": BOT_COBRA,
        "passes_no_mvp": PASSES_NO_MVP,
        "canal_robo": CANAL_ROBO,
        "numero_humano": NUMERO_HUMANO,
        "numero_humano_wa": NUMERO_HUMANO_WA,
        "texto_opt_in": TEXTO_OPT_IN,
        "texto_oferta": TEXTO_OFERTA,
    }
