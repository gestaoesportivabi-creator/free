import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pypdf import PdfReader

import pdf_relatorio
from identidade import CIANO, FUNDO, LOGO, MARCA
from pdf_relatorio import (
    LEGENDA_VAZIO,
    VAZIO,
    celula_jogador,
    gerar_de_arquivo,
    gerar_pdf,
    valor_medido,
)


def _fluxo(pagina) -> bytes:
    conteudo = pagina.get_contents()
    if conteudo is None:
        return b""
    if isinstance(conteudo, list):
        return b"".join(item.get_data() for item in conteudo)
    return conteudo.get_data()
from saida import carregar

EXEMPLO = Path(__file__).resolve().parents[1] / "exemplos" / "joinville-jaragua.saida.v1.json"
FRASE_PROIBIDA = "Comissão não decide"


def _texto_pdf(caminho: Path) -> str:
    leitor = PdfReader(str(caminho))
    return "\n".join((pagina.extract_text() or "") for pagina in leitor.pages)


def _bytes_pdf(caminho: Path) -> bytes:
    return caminho.read_bytes()


class ValorMedidoTeste(unittest.TestCase):
    def test_ausente_nao_vira_zero(self):
        self.assertEqual(valor_medido(None), VAZIO)
        self.assertEqual(valor_medido(""), VAZIO)
        self.assertEqual(valor_medido(0), "0")
        self.assertEqual(valor_medido(0, "passes", {"passes"}), VAZIO)

    def test_celula_jogador_respeita_nao_medido_e_passe(self):
        nao = {"posse_s", "passes", "jogador"}
        linha = {"jogador": None, "posse_s": 12, "passes": 4, "trocas": 0}
        self.assertEqual(celula_jogador(linha, "jogador", nao), VAZIO)
        self.assertEqual(celula_jogador(linha, "posse_s", nao), VAZIO)
        self.assertEqual(celula_jogador(linha, "passes", nao), VAZIO)
        self.assertEqual(celula_jogador(linha, "trocas", nao), "0")
        self.assertEqual(celula_jogador({}, "desarmes", set()), VAZIO)


class PdfExemploDia5Teste(unittest.TestCase):
    def setUp(self):
        self.doc = carregar(EXEMPLO)
        self.tmp = tempfile.TemporaryDirectory()
        self.pdf = Path(self.tmp.name) / "joinville.pdf"
        gerar_pdf(self.doc, self.pdf)
        self.texto = _texto_pdf(self.pdf)
        self.leitor = PdfReader(str(self.pdf))

    def tearDown(self):
        self.tmp.cleanup()

    def test_arquivo_pdf_valido_com_logo_do_repositorio(self):
        self.assertTrue(self.pdf.is_file())
        self.assertGreater(self.pdf.stat().st_size, 1000)
        self.assertTrue(_bytes_pdf(self.pdf).startswith(b"%PDF"))
        self.assertEqual(len(self.leitor.pages), 1)
        self.assertTrue(LOGO.is_file())
        self.assertIn("/XObject", self.leitor.pages[0]["/Resources"])

    def test_identidade_scout21_sem_frase_proibida(self):
        self.assertIn(MARCA, self.texto)
        self.assertIn("Joinville x Jaraguá", self.texto)
        self.assertIn("Gestão esportiva baseada em dados para decisões vencedoras", self.texto)
        self.assertNotIn(FRASE_PROIBIDA, self.texto)
        self.assertNotIn("Comissão não decide", self.texto)
        fluxo = b"".join(_fluxo(pagina) for pagina in self.leitor.pages)
        # #09090b e #00f0ff no fluxo de desenho, depois de descompactar.
        self.assertIn(b".035294", fluxo)
        self.assertIn(b".043137", fluxo)
        self.assertIn(b".941176", fluxo)
        self.assertEqual(FUNDO, "#09090b")
        self.assertEqual(CIANO, "#00f0ff")

    def test_numeros_medidos_da_corrida(self):
        self.assertIn("44 mil", self.texto)
        self.assertIn("86%", self.texto)
        self.assertIn("517", self.texto)
        self.assertIn("253", self.texto)
        self.assertIn("144", self.texto)
        self.assertIn("120", self.texto)
        self.assertIn("CPU, sem GPU", self.texto)
        self.assertIn("Kaggle não entrou", self.texto)

    def test_nao_inventa_placar_gol_passe_nem_atleta(self):
        self.assertIn(LEGENDA_VAZIO, self.texto)
        self.assertIn("Nenhuma linha de atleta", self.texto)
        self.assertIn("Nenhuma nesta corrida", self.texto)
        self.assertNotRegex(self.texto, r"PLACAR\s+não medido")
        self.assertNotRegex(self.texto, r"GOLS\s+não medido")
        self.assertNotRegex(self.texto, r"Jogador\s+não medido")
        self.assertNotIn("0,7", self.texto)
        self.assertNotIn("53 IDs", self.texto)
        self.assertNotIn("2 x 1", self.texto)
        self.assertNotIn("2x1", self.texto)
        self.assertNotRegex(self.texto, r"Passes\s+0\b")
        self.assertNotRegex(self.texto, r"Gols\s+0\b")
        self.assertNotRegex(self.texto, r"Placar\s+0\b")
        for rotulo in (
            "Jogador",
            "Número",
            "Time do app",
            "Posse (s)",
            "Tempo de bola (s)",
            "Passes",
            "Trocas",
            "Desarmes",
            "Disputas",
            "Gols",
            "Placar",
            "Fronteira de fala",
        ):
            self.assertIn(rotulo, self.texto)

    def test_cli_grava_pdf(self):
        destino = Path(self.tmp.name) / "cli.pdf"
        codigo = pdf_relatorio.main([str(EXEMPLO), "--out", str(destino)])
        self.assertEqual(codigo, 0)
        self.assertTrue(destino.is_file())
        self.assertIn("44 mil", _texto_pdf(destino))


class PdfNaoInventaZeroTeste(unittest.TestCase):
    def test_jogador_com_zero_medido_mostra_zero_e_nulo_fica_nao_medido(self):
        doc = json.loads(EXEMPLO.read_text(encoding="utf-8"))
        doc["nao_medido"] = ["passes", "gols", "placar"]
        doc["jogadores"] = [
            {
                "jogador": "Atleta A",
                "numero": 7,
                "time": None,
                "posse_s": 0,
                "passes": None,
                "trocas": 0,
                "desarmes": None,
                "disputas": 2,
                "confianca": 0.8,
            }
        ]
        with tempfile.TemporaryDirectory() as pasta:
            pdf = Path(pasta) / "linha.pdf"
            gerar_pdf(doc, pdf)
            texto = _texto_pdf(pdf)
        self.assertIn("Atleta A", texto)
        self.assertIn("7", texto)
        self.assertIn(LEGENDA_VAZIO, texto)
        self.assertIn("Passe fica fora do PDF do MVP", texto)
        self.assertNotIn("não medido", texto.replace(LEGENDA_VAZIO, ""))
        self.assertEqual(texto.count("não medido"), texto.count(LEGENDA_VAZIO))
        self.assertNotIn(FRASE_PROIBIDA, texto)
        self.assertNotRegex(texto, r"Passes\s+4\b")

    def test_campo_medido_igual_a_zero_permanece_zero(self):
        doc = json.loads(EXEMPLO.read_text(encoding="utf-8"))
        doc["medido"]["deteccoes"] = 0
        doc["medido"]["deteccoes_texto"] = "0"
        doc["medido"]["rastreios"] = 0
        doc["medido"]["rastreios_por_cor"] = {"escuro": 0, "amarelo": 0, "incerto": 0}
        with tempfile.TemporaryDirectory() as pasta:
            pdf = Path(pasta) / "zero.pdf"
            gerar_pdf(doc, pdf)
            texto = _texto_pdf(pdf)
        self.assertIn("0", texto)
        self.assertNotIn("44 mil", texto)

    def test_gerar_de_arquivo_le_o_exemplo(self):
        with tempfile.TemporaryDirectory() as pasta:
            pdf = Path(pasta) / "de-arquivo.pdf"
            gerar_de_arquivo(EXEMPLO, pdf)
            self.assertTrue(pdf.read_bytes().startswith(b"%PDF"))


if __name__ == "__main__":
    unittest.main()
