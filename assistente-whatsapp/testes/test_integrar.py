import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from integrar import IntegracaoError, folha_mvp, integrar

FIXTURE = Path(__file__).resolve().parents[1] / "exemplos" / "detector-entrega.fixture.v1.json"


class IntegracaoDetectorTeste(unittest.TestCase):
    def test_fixture_vira_anotacao_e_folha_sem_passe_nem_atleta(self):
        with tempfile.TemporaryDirectory() as pasta:
            destino = Path(pasta) / "corrida"
            documento = integrar(FIXTURE, destino)
            self.assertEqual(documento["versao"], "scout21.assistente.integracao.v1")
            self.assertTrue(documento["contrato_detector"]["arquivo_entregue"])
            self.assertEqual(documento["anotacao_versao"], "scout21.anotacao-video.v1")
            self.assertEqual(documento["folha"]["jogadores"], [])
            self.assertTrue(documento["folha"]["tracks_nao_sao_atletas"])
            self.assertEqual(documento["folha"]["n_tracks"], 2)
            self.assertTrue(documento["folha"]["passes_ocultos"])
            self.assertIn("passes", documento["folha"]["nao_medido"])
            self.assertIsNone(documento["folha"]["times"][0]["passes"])
            self.assertEqual(documento["folha"]["times"][0]["posse_pct"], 25)
            self.assertEqual(documento["folha"]["times"][1]["posse_pct"], 75)
            self.assertEqual(documento["app"]["lineup"]["possessionSecondsWith"], 10)
            self.assertEqual(documento["app"]["lineup"]["possessionSecondsWithout"], 30)
            self.assertIsNone(documento["app"]["estatisticas"])
            self.assertFalse(documento["publicacao"]["permitido"])
            self.assertIn("revisao_humana_pendente", documento["publicacao"]["motivos"])
            self.assertFalse(documento["publicacao"]["gravar_banco"])
            self.assertTrue((destino / "detector-entrega.v1.json").exists())
            self.assertTrue((destino / "detector-entrega.v1.anotacao.json").exists())
            gravado = json.loads((destino / "integracao.v1.json").read_text(encoding="utf-8"))
            self.assertEqual(gravado["defaults"]["experiencia_dias"], 7)
            self.assertEqual(gravado["defaults"]["app_trial_dias"], 30)
            self.assertFalse(gravado["defaults"]["bot_cobra"])

    def test_revisao_aceita_em_jogo_vazio_ainda_nao_grava_banco(self):
        with tempfile.TemporaryDirectory() as pasta:
            documento = integrar(
                FIXTURE,
                Path(pasta),
                jogo={"lineup": {}},
                revisao={"status": "aceito", "cor_confirmada": True},
            )
            self.assertTrue(documento["publicacao"]["permitido"])
            self.assertFalse(documento["publicacao"]["escreve_jogos"])
            self.assertEqual(
                documento["publicacao"]["lineup_proposto"]["possessionSource"],
                "video",
            )

    def test_versao_errada_nao_converte(self):
        with tempfile.TemporaryDirectory() as pasta:
            ruim = Path(pasta) / "ruim.json"
            ruim.write_text(json.dumps({"versao": "outra"}), encoding="utf-8")
            with self.assertRaises(IntegracaoError):
                integrar(ruim, Path(pasta) / "out")

    def test_folha_esconde_passe_mesmo_quando_o_detector_mandou(self):
        anotacao = {
            "avisos": [],
            "tempo_bola_s": 40,
            "jogadores": [{"track_id": "1", "passes": 4}],
            "times": [
                {
                    "time": "azul",
                    "n_tracks": 1,
                    "posse_s": 10,
                    "posse_pct": 25,
                    "passes": 4,
                    "trocas": 1,
                    "desarmes": 0,
                    "disputas": 1,
                }
            ],
        }
        folha = folha_mvp(anotacao)
        self.assertIsNone(folha["times"][0]["passes"])
        self.assertEqual(folha["jogadores"], [])
        self.assertNotIn(4, [folha["times"][0]["passes"]])


if __name__ == "__main__":
    unittest.main()
