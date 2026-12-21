import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from corte import Fala, cai_na_fala, propor_cortes


class CorteTeste(unittest.TestCase):
    def test_silencio_inteiro_corta_no_alvo(self):
        cortes = propor_cortes(1800)
        self.assertEqual([corte.t_s for corte in cortes], [300, 600, 900, 1200, 1500])
        self.assertTrue(all(corte.motivo == "silencio" for corte in cortes))

    def test_fala_no_alvo_empurra_o_corte_para_o_silencio(self):
        falas = [Fala(290, 310)]
        cortes = propor_cortes(900, falas)
        self.assertGreater(cortes[0].t_s, 310)
        self.assertLess(cortes[0].t_s, 311)
        self.assertFalse(any(cai_na_fala(corte.t_s, falas) for corte in cortes))

    def test_fala_continua_nao_corta(self):
        self.assertEqual(propor_cortes(900, [Fala(0, 900)]), [])

    def test_silencio_curto_nao_serve(self):
        falas = [Fala(0, 299.9), Fala(300.2, 500)]
        cortes = propor_cortes(900, falas, silencio_min_s=0.35)
        self.assertGreater(cortes[0].t_s, 500)
        self.assertFalse(any(cai_na_fala(corte.t_s, falas) for corte in cortes))

    def test_relogio_cairia_na_fala_e_a_proposta_nao(self):
        falas = [Fala(290, 310), Fala(590, 620), Fala(890, 910)]
        relogio = [300, 600, 900, 1200, 1500]
        self.assertTrue(any(cai_na_fala(t, falas) for t in relogio))
        proposta = propor_cortes(1800, falas)
        self.assertTrue(proposta)
        self.assertFalse(any(cai_na_fala(corte.t_s, falas) for corte in proposta))

    def test_falas_sobrepostas_viram_um_intervalo(self):
        falas = [Fala(100, 200), Fala(150, 400)]
        cortes = propor_cortes(900, falas)
        self.assertFalse(any(cai_na_fala(corte.t_s, falas) for corte in cortes))
        self.assertTrue(all(corte.t_s > 400 or corte.t_s < 100 for corte in cortes))

    def test_duracao_invalida(self):
        with self.assertRaises(ValueError):
            propor_cortes(0)


if __name__ == "__main__":
    unittest.main()
