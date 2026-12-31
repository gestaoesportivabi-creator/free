import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from revisao import jogo_tem_coleta, propor_publicacao

ANOTACAO = {
    "app": {
        "lineup": {
            "possessionSecondsWith": 10,
            "possessionSecondsWithout": 30,
        },
        "estatisticas": None,
    }
}

CLOCK = {
    "currentTimeSeconds": 120,
    "period": "1T",
    "state": "PRIMEIRO_TEMPO",
    "isRunning": True,
    "firstHalfLocked": False,
}


class RevisaoPublicacaoTeste(unittest.TestCase):
    def test_sem_revisao_nao_publica(self):
        proposta = propor_publicacao(ANOTACAO, {}, {"status": "pendente"})
        self.assertFalse(proposta["permitido"])
        self.assertIn("revisao_humana_pendente", proposta["motivos"])
        self.assertFalse(proposta["gravar_banco"])
        self.assertIsNone(proposta["lineup_proposto"])
        self.assertFalse(proposta["passes_publicados"])

    def test_sem_cor_confirmada_nao_publica(self):
        proposta = propor_publicacao(
            ANOTACAO, {}, {"status": "aceito", "cor_confirmada": False}
        )
        self.assertFalse(proposta["permitido"])
        self.assertIn("cor_do_time_nao_confirmada", proposta["motivos"])

    def test_jogo_vazio_aceito_propoe_posse_no_lineup(self):
        proposta = propor_publicacao(
            ANOTACAO, {"lineup": {}}, {"status": "aceito", "cor_confirmada": True}
        )
        self.assertTrue(proposta["permitido"])
        self.assertEqual(proposta["lineup_proposto"]["possessionSecondsWith"], 10)
        self.assertEqual(proposta["lineup_proposto"]["possessionSecondsWithout"], 30)
        self.assertEqual(proposta["lineup_proposto"]["possessionSource"], "video")
        self.assertNotIn("possession_seconds_with", proposta["lineup_proposto"])
        self.assertIsNone(proposta["estatisticas"])
        self.assertFalse(proposta["gravar_banco"])
        self.assertFalse(proposta["recria_coluna_posse"])

    def test_coleta_existente_nao_e_sobrescrita(self):
        jogo = {
            "lineup": {
                "possessionSecondsWith": 70,
                "possessionSecondsWithout": 30,
            }
        }
        self.assertTrue(jogo_tem_coleta(jogo))
        proposta = propor_publicacao(
            ANOTACAO, jogo, {"status": "aceito", "cor_confirmada": True}
        )
        self.assertFalse(proposta["permitido"])
        self.assertIn("coleta_existente_nao_sobrescreve", proposta["motivos"])
        self.assertIsNone(proposta["lineup_proposto"])

    def test_fita_humana_tambem_bloqueia(self):
        jogo = {"post_match_event_log": [{"action": "goal"}]}
        proposta = propor_publicacao(
            ANOTACAO, jogo, {"status": "aceito", "cor_confirmada": True}
        )
        self.assertFalse(proposta["permitido"])
        self.assertIn("coleta_existente_nao_sobrescreve", proposta["motivos"])

    def test_clock_snapshot_permanece_no_lineup_proposto(self):
        jogo = {"lineup": {"clockSnapshot": CLOCK, "kickoffTime": "20:00"}}
        proposta = propor_publicacao(
            ANOTACAO, jogo, {"status": "aceito", "cor_confirmada": True}
        )
        self.assertTrue(proposta["permitido"])
        self.assertEqual(proposta["lineup_proposto"]["clockSnapshot"], CLOCK)
        self.assertEqual(proposta["clockSnapshot_preservado"], CLOCK)
        self.assertTrue(proposta["clockSnapshot_intocado"])
        self.assertEqual(proposta["lineup_proposto"]["kickoffTime"], "20:00")

    def test_posse_incompleta_nao_vira_zero(self):
        anotacao = {
            "app": {
                "lineup": {
                    "possessionSecondsWith": None,
                    "possessionSecondsWithout": None,
                }
            }
        }
        proposta = propor_publicacao(
            anotacao, {}, {"status": "aceito", "cor_confirmada": True}
        )
        self.assertFalse(proposta["permitido"])
        self.assertIn("posse_incompleta", proposta["motivos"])


if __name__ == "__main__":
    unittest.main()
