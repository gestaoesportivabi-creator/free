import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import consultar
from saida import carregar, csv_jogadores, csv_totais, gravar, render_tecnico, validar

EXEMPLO = Path(__file__).resolve().parents[1] / "exemplos" / "joinville-jaragua.saida.v1.json"


class ExemploDia5Teste(unittest.TestCase):
    def setUp(self):
        self.doc = carregar(EXEMPLO)

    def test_numeros_conhecidos_e_soma_das_cores(self):
        medido = self.doc["medido"]
        self.assertEqual(medido["deteccoes"], 44000)
        self.assertEqual(medido["deteccoes_texto"], "44 mil")
        self.assertEqual(medido["bola_nos_quadros"], "86%")
        cores = medido["rastreios_por_cor"]
        self.assertEqual(cores, {"escuro": 253, "amarelo": 144, "incerto": 120})
        self.assertEqual(sum(cores.values()), medido["rastreios"])
        self.assertEqual(medido["rastreios"], 517)

    def test_corrida_e_corte_sem_reprocessar(self):
        self.assertEqual(self.doc["execucao"]["hardware"], "cpu")
        self.assertFalse(self.doc["execucao"]["gpu"])
        self.assertFalse(self.doc["execucao"]["kaggle_usado"])
        self.assertEqual(self.doc["corte"]["trechos"], 6)
        self.assertEqual(self.doc["corte"]["duracao_trecho_s"], 300)
        self.assertEqual(self.doc["corte"]["metodo_usado"], "relogio_fixo")
        self.assertFalse(self.doc["corte"]["jogo_reprocessado"])
        self.assertFalse(self.doc["contrato_detector"]["arquivo_entregue"])

    def test_jogador_vazio_e_sem_estimativa(self):
        self.assertEqual(self.doc["jogadores"], [])
        self.assertEqual(self.doc["estimativa"], {})
        self.assertIn("posse_s", self.doc["nao_medido"])
        self.assertIn("passes", self.doc["nao_medido"])
        self.assertIn("fronteira_de_fala", self.doc["nao_medido"])

    def test_folha_do_tecnico_nao_inventa_numero(self):
        texto = render_tecnico(self.doc)
        self.assertIn("Joinville x Jaraguá", texto)
        self.assertIn("44 mil", texto)
        self.assertIn("86%", texto)
        self.assertIn("517", texto)
        self.assertIn("253", texto)
        self.assertIn("144", texto)
        self.assertIn("120", texto)
        self.assertIn("Nenhuma nesta corrida.", texto)
        self.assertIn("Nenhuma linha de atleta.", texto)
        self.assertIn("exemplos/joinville-jaragua.saida.v1.json", texto)
        self.assertNotIn("0,7", texto)
        self.assertNotIn("53 IDs", texto)
        self.assertNotRegex(texto, r"Passes \| [1-9]")
        self.assertNotIn("| 0 |", texto)

    def test_csv_celula_vazia_nao_e_zero(self):
        jogadores = csv_jogadores(self.doc)
        self.assertTrue(jogadores.startswith("jogador;numero;time;posse_s;passes;"))
        self.assertEqual(jogadores.strip().count("\n"), 0)
        totais = csv_totais(self.doc)
        self.assertIn("deteccoes;44000;medido", totais)
        self.assertIn("bola_nos_quadros;86%;medido", totais)
        self.assertIn("rastreios_escuro;253;medido", totais)
        self.assertIn("posse_s;;nao_medido", totais)
        self.assertIn("passes;;nao_medido", totais)
        self.assertNotIn("passes;0;", totais)

    def test_consulta_por_chave(self):
        with redirect_stdout(io.StringIO()) as saida_cmd:
            codigo = consultar.main([str(EXEMPLO), "--chave", "deteccoes"])
        self.assertEqual(codigo, 0)
        self.assertEqual(saida_cmd.getvalue().strip(), "44000")
        self.assertEqual(consultar.responder(self.doc, "bola"), "86%")
        self.assertEqual(consultar.responder(self.doc, "jogadores"), [])

    def test_gravar_e_ler_de_volta(self):
        with tempfile.TemporaryDirectory() as pasta:
            destino = Path(pasta) / "corrida-dia-5" / "saida.v1.json"
            gravar(destino, self.doc)
            de_volta = carregar(destino)
            self.assertEqual(de_volta["medido"]["rastreios"], 517)

    def test_soma_errada_nao_passa(self):
        quebrado = json.loads(json.dumps(self.doc))
        quebrado["medido"]["rastreios_por_cor"]["escuro"] = 1
        with self.assertRaises(ValueError):
            validar(quebrado)


if __name__ == "__main__":
    unittest.main()
