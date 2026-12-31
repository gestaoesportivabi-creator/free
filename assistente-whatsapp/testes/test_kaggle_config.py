import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from kaggle_config import EXEMPLO, ler_env_exemplo, ler_ponto_kaggle


class KaggleConfigTeste(unittest.TestCase):
    def test_exemplo_nao_tem_segredo(self):
        valores = ler_env_exemplo(EXEMPLO)
        for chave in ("KAGGLE_USERNAME", "KAGGLE_KEY", "KAGGLE_KERNEL_SLUG"):
            self.assertIn(chave, valores)
            self.assertEqual(valores[chave], "")
        self.assertTrue(all(valor == "" for valor in valores.values()))
        self.assertNotIn("99148", "".join(valores.values()))

    def test_vazio_fica_na_cpu_deste_workspace(self):
        ponto = ler_ponto_kaggle({})
        self.assertFalse(ponto["pronto_para_preencher"])
        self.assertFalse(ponto["login_implementado"])
        self.assertEqual(ponto["acelerador"], "cpu")
        self.assertEqual(ponto["onde_roda"], "este_workspace")

    def test_chave_preenchida_nao_volta_no_resultado(self):
        ponto = ler_ponto_kaggle(
            {
                "KAGGLE_USERNAME": "bruno",
                "KAGGLE_KEY": "SEGREDO-NAO-PODE-VAZAR",
                "KAGGLE_KERNEL_SLUG": "bruno/scout",
            }
        )
        texto = json.dumps(ponto)
        self.assertNotIn("SEGREDO", texto)
        self.assertTrue(ponto["pronto_para_preencher"])
        self.assertFalse(ponto["login_implementado"])
        self.assertEqual(ponto["acelerador"], "cpu")


if __name__ == "__main__":
    unittest.main()
