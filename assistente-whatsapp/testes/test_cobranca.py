import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from cobranca import (
    APP_TRIAL_DIAS,
    BOT_COBRA,
    CHECKOUT_HABILITADO,
    COBRANCA_ATIVA,
    CONTRATO_VERSAO,
    EXPERIENCIA_DIAS,
    GRAVAR_BANCO,
    JOGO_MAX_S,
    JOGOS_NO_MES,
    OFERTA_JOGO_BRL,
    OFERTA_MES_BRL,
    PIX_HABILITADO,
    STRIPE_LIVE,
    avaliar_acesso,
    catalogo,
    checkout_bloqueado,
    marcar_pago_rascunho,
)
from defaults import TEXTO_OFERTA

OPT_IN = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)
SCHEMA = Path(__file__).resolve().parents[1] / "formato" / "cobranca.v1.schema.json"


class CobrancaDia8Teste(unittest.TestCase):
    def _base(self, **extra):
        dados = dict(
            opted_in_at=OPT_IN,
            agora=OPT_IN + timedelta(days=1),
            autorizou_imagem=True,
            clipes_prontos=0,
            gpu_usd_gasto=0.0,
            gpu_usd_estimado=0.2,
            duracao_s=45,
        )
        dados.update(extra)
        return avaliar_acesso(**dados)

    def test_catalogo_bate_com_o_contrato_e_nao_cobra(self):
        dados = catalogo()
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        self.assertEqual(dados["versao"], CONTRATO_VERSAO)
        self.assertEqual(dados["versao"], schema["properties"]["versao"]["const"])
        self.assertTrue(dados["rascunho"])
        self.assertFalse(dados["bot_cobra"])
        self.assertFalse(dados["cobranca_ativa"])
        self.assertFalse(dados["stripe_live"])
        self.assertFalse(dados["checkout"])
        self.assertFalse(dados["pix"])
        self.assertFalse(dados["gravar_banco"])
        self.assertEqual(dados["experiencia_dias"], 7)
        self.assertEqual(dados["app_trial_dias"], 30)
        precos = {p["id"]: p["preco_brl"] for p in dados["planos"]}
        self.assertEqual(precos["jogo"], 49)
        self.assertEqual(precos["mes"], 149)
        self.assertEqual(precos["experiencia"], 0)
        self.assertEqual(dados["planos_fora_do_anuncio"], ["escolinha", "clube", "liga"])
        self.assertNotIn("Pix", dados["texto_oferta"])
        self.assertEqual(dados["scout_subscriptions"], "intocado")
        self.assertFalse(BOT_COBRA)
        self.assertFalse(COBRANCA_ATIVA)
        self.assertFalse(STRIPE_LIVE)
        self.assertFalse(CHECKOUT_HABILITADO)
        self.assertFalse(PIX_HABILITADO)
        self.assertFalse(GRAVAR_BANCO)
        self.assertEqual(OFERTA_JOGO_BRL, 49)
        self.assertEqual(OFERTA_MES_BRL, 149)
        self.assertEqual(EXPERIENCIA_DIAS, 7)
        self.assertEqual(APP_TRIAL_DIAS, 30)
        self.assertEqual(JOGOS_NO_MES, 4)
        self.assertEqual(JOGO_MAX_S, 2400)

    def test_checkout_fica_desligado(self):
        bloqueio = checkout_bloqueado()
        self.assertFalse(bloqueio["enabled"])
        self.assertEqual(bloqueio["status"], 503)
        self.assertFalse(bloqueio["stripe_live"])
        self.assertIn("não cobra", bloqueio["texto"])

    def test_experiencia_continua_liberando_clipe(self):
        resultado = self._base()
        self.assertTrue(resultado["permitido"])
        self.assertEqual(resultado["modo"], "experiencia")
        self.assertFalse(resultado["cobra"])
        self.assertFalse(resultado["app_trial_libera_whatsapp"])

    def test_dia_8_oferece_sem_cobrar(self):
        resultado = self._base(agora=OPT_IN + timedelta(days=7))
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "dia_8")
        self.assertTrue(resultado["oferta"])
        self.assertFalse(resultado["cobra"])
        self.assertFalse(resultado["checkout"])
        self.assertEqual(resultado["texto"], TEXTO_OFERTA)

    def test_trial_do_app_nao_libera_whatsapp_no_dia_8(self):
        resultado = self._base(
            agora=OPT_IN + timedelta(days=7),
            app_trial_ends_at=OPT_IN + timedelta(days=30),
        )
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "dia_8")
        self.assertFalse(resultado["app_trial_libera_whatsapp"])
        self.assertEqual(resultado["app_trial_dias"], 30)
        self.assertEqual(resultado["experiencia_dias"], 7)

    def test_jogo_de_40_min_na_experiencia_pede_plano_pago(self):
        resultado = self._base(duracao_s=1200)
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "jogo_pago")
        self.assertTrue(resultado["oferta"])
        self.assertFalse(resultado["cobra"])

    def test_jogo_marcado_pago_libera_40_min(self):
        direito = marcar_pago_rascunho(plano="jogo", agora=OPT_IN)
        resultado = self._base(
            agora=OPT_IN + timedelta(days=8),
            duracao_s=1200,
            direito=direito,
        )
        self.assertTrue(resultado["permitido"])
        self.assertEqual(resultado["modo"], "jogo")
        self.assertFalse(resultado["cobra"])
        self.assertFalse(direito["gravar_banco"])

    def test_mes_libera_quatro_jogos_e_o_quinto_pede_avulso(self):
        direito = marcar_pago_rascunho(plano="mes", agora=OPT_IN + timedelta(days=8))
        quarto = self._base(
            agora=OPT_IN + timedelta(days=9),
            duracao_s=1800,
            direito={**direito, "jogos_mes_usados": 3},
        )
        self.assertTrue(quarto["permitido"])
        self.assertEqual(quarto["jogos_mes_restantes"], 0)
        quinto = self._base(
            agora=OPT_IN + timedelta(days=9),
            duracao_s=1800,
            direito={**direito, "jogos_mes_usados": 4},
        )
        self.assertFalse(quinto["permitido"])
        self.assertEqual(quinto["motivo"], "mes_esgotado")
        self.assertTrue(quinto["oferta"])
        self.assertFalse(quinto["cobra"])

    def test_quinto_jogo_passa_com_avulso_marcado(self):
        direito = marcar_pago_rascunho(
            plano="mes",
            agora=OPT_IN + timedelta(days=8),
            jogos_avulsos=1,
        )
        resultado = self._base(
            agora=OPT_IN + timedelta(days=9),
            duracao_s=1800,
            direito={**direito, "jogos_mes_usados": 4},
        )
        self.assertTrue(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "jogo_avulso")

    def test_job_falhou_nao_consome_jogo_pago(self):
        direito = marcar_pago_rascunho(plano="jogo", agora=OPT_IN)
        resultado = self._base(
            agora=OPT_IN + timedelta(days=8),
            duracao_s=900,
            direito=direito,
            job_falhou=True,
        )
        self.assertTrue(resultado["permitido"])
        self.assertFalse(resultado["consome_jogo"])
        self.assertEqual(resultado["jogos_avulsos_restantes"], 1)

    def test_sql_ilustrativo_nao_esta_nas_migrations(self):
        sql = Path(__file__).resolve().parents[1] / "sql" / "whatsapp-video-cobranca.ilustrativo.sql"
        texto = sql.read_text(encoding="utf-8")
        self.assertIn("ILUSTRATIVO", texto)
        self.assertIn("Não aplicar", texto)
        self.assertIn("whatsapp_video_direitos", texto)
        self.assertNotIn("ALTER TABLE scout_subscriptions", texto)
        migrations = Path(__file__).resolve().parents[2] / "backend" / "migrations"
        nomes = [p.name for p in migrations.glob("*.sql")]
        self.assertFalse(any("whatsapp" in n for n in nomes))


if __name__ == "__main__":
    unittest.main()
