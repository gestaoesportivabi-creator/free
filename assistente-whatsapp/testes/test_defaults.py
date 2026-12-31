import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from defaults import (
    APP_TRIAL_DIAS,
    BOT_COBRA,
    CANAL_ROBO,
    CLIPE_MAX_S,
    CLIPES_MAX,
    EXPERIENCIA_DIAS,
    GPU_TETO_USD_POR_TELEFONE,
    NUMERO_HUMANO,
    OFERTA_JOGO_BRL,
    OFERTA_MES_BRL,
    OPT_IN_VERSAO,
    PASSES_NO_MVP,
    TEXTO_OFERTA,
    TEXTO_OPT_IN,
    defaults,
)


class DefaultsPlanoTeste(unittest.TestCase):
    def test_defaults_do_pr_38(self):
        self.assertEqual(EXPERIENCIA_DIAS, 7)
        self.assertEqual(CLIPES_MAX, 3)
        self.assertEqual(CLIPE_MAX_S, 60)
        self.assertEqual(GPU_TETO_USD_POR_TELEFONE, 2.0)
        self.assertEqual(OFERTA_JOGO_BRL, 49)
        self.assertEqual(OFERTA_MES_BRL, 149)
        self.assertEqual(APP_TRIAL_DIAS, 30)
        self.assertEqual(OPT_IN_VERSAO, "wa-experiencia-7d-1")
        self.assertFalse(BOT_COBRA)
        self.assertFalse(PASSES_NO_MVP)
        self.assertEqual(CANAL_ROBO, "cloud_api_numero_novo")
        self.assertEqual(NUMERO_HUMANO, "(48) 99148-6176")

    def test_opt_in_cita_os_dois_prazos_e_a_oferta(self):
        self.assertIn("7 dias", TEXTO_OPT_IN)
        self.assertIn("3 clipes", TEXTO_OPT_IN)
        self.assertIn("60 segundos", TEXTO_OPT_IN)
        self.assertIn("30 dias", TEXTO_OPT_IN)
        self.assertIn("R$ 49", TEXTO_OPT_IN)
        self.assertIn("R$ 149", TEXTO_OPT_IN)
        self.assertIn("não cobra", TEXTO_OPT_IN)
        self.assertIn("inclusive menores", TEXTO_OPT_IN)

    def test_oferta_nao_cobra_e_manda_ao_humano(self):
        self.assertIn("R$ 49", TEXTO_OFERTA)
        self.assertIn("R$ 149", TEXTO_OFERTA)
        self.assertIn("não cobra", TEXTO_OFERTA)
        self.assertIn("(48) 99148-6176", TEXTO_OFERTA)
        self.assertNotIn("Pix", TEXTO_OFERTA)
        self.assertFalse(defaults()["bot_cobra"])


if __name__ == "__main__":
    unittest.main()
