import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from cota import avaliar, experiencia_ate
from defaults import TEXTO_OFERTA

OPT_IN = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)


class CotaExperienciaTeste(unittest.TestCase):
    def _ok(self, **extra):
        base = dict(
            opted_in_at=OPT_IN,
            agora=OPT_IN + timedelta(days=1),
            autorizou_imagem=True,
            clipes_prontos=0,
            gpu_usd_gasto=0.0,
            gpu_usd_estimado=0.2,
            duracao_s=45,
        )
        base.update(extra)
        return avaliar(**base)

    def test_experiencia_dura_sete_dias_a_partir_do_opt_in(self):
        self.assertEqual(experiencia_ate(OPT_IN), OPT_IN + timedelta(days=7))

    def test_clipe_dentro_da_cota_passa(self):
        resultado = self._ok()
        self.assertTrue(resultado["permitido"])
        self.assertFalse(resultado["cobra"])
        self.assertEqual(resultado["clipes_restantes"], 2)

    def test_sem_opt_in_nao_ha_job(self):
        resultado = self._ok(opted_in_at=None)
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "sem_opt_in")

    def test_sem_autorizacao_de_imagem_nao_ha_job(self):
        resultado = self._ok(autorizou_imagem=False)
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "sem_autorizacao_imagem")

    def test_quarto_clipe_recebe_oferta_sem_cobrar(self):
        resultado = self._ok(clipes_prontos=3)
        self.assertFalse(resultado["permitido"])
        self.assertTrue(resultado["oferta"])
        self.assertFalse(resultado["cobra"])
        self.assertEqual(resultado["texto"], TEXTO_OFERTA)
        self.assertEqual(resultado["motivo"], "cota_clipes")

    def test_dia_8_recebe_oferta(self):
        resultado = self._ok(agora=OPT_IN + timedelta(days=7))
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "dia_8")
        self.assertTrue(resultado["oferta"])
        self.assertFalse(resultado["cobra"])

    def test_jogo_de_40_min_fica_fora_da_experiencia(self):
        resultado = self._ok(duracao_s=61)
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "jogo_fora_da_experiencia")
        self.assertFalse(resultado["oferta"])

    def test_teto_de_dois_dolares_por_telefone(self):
        resultado = self._ok(gpu_usd_gasto=1.9, gpu_usd_estimado=0.2)
        self.assertFalse(resultado["permitido"])
        self.assertEqual(resultado["motivo"], "teto_gpu")
        self.assertTrue(resultado["oferta"])

    def test_job_falhou_nao_consome_clipe(self):
        resultado = self._ok(job_falhou=True, clipes_prontos=2)
        self.assertTrue(resultado["permitido"])
        self.assertFalse(resultado["consome_clipe"])
        self.assertEqual(resultado["clipes_restantes"], 1)


if __name__ == "__main__":
    unittest.main()
