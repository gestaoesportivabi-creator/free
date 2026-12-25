"""Relatório PDF do Assistente WhatsApp, na identidade visual do Scout 21.

Lê um JSON scout21.assistente.saida.v1. Não reabre o vídeo e não recalcula.
Campo não medido fica com célula vazia. Zero só entra quando foi medido.
Rastreio de camisa não vira atleta. Passe não entra no PDF do MVP.
"""

from __future__ import annotations

import argparse
import io
from pathlib import Path

from PIL import Image
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from identidade import (
    BORDA,
    BRANCO,
    CAMINHOS_FONTE,
    CARD,
    CIANO,
    FONTES_CORPO,
    FONTES_TITULO,
    FRASE_CABECALHO,
    FUNDO,
    LOGO,
    MARCA,
    PRETO,
    SITE,
    TEXTO_SECUNDARIO,
)
from saida import COLUNAS_JOGADOR, CORES, ROTULOS_JOGADOR, carregar

VAZIO = ""
LEGENDA_VAZIO = "Célula vazia é dado não medido."
PAGE_SIZE = landscape(A4)
PAGE_W, PAGE_H = PAGE_SIZE
MARGIN = 13 * mm
RODAPE_Y = 13 * mm

# Passe fica de fora do PDF do MVP, mesmo que um dia venha contado.
COLUNAS_PDF = tuple(coluna for coluna in COLUNAS_JOGADOR if coluna != "passes")


def _hex_rgb(cor: str) -> tuple[float, float, float]:
    cor = cor.lstrip("#")
    return tuple(int(cor[i : i + 2], 16) / 255 for i in (0, 2, 4))


def _procurar_ttf(familia: str, negrito: bool = False, italico: bool = False) -> Path | None:
    chave = familia.lower().replace(" ", "")
    sufixos = []
    if negrito and italico:
        sufixos.extend(("BoldItalic", "bolditalic", "Bold-Italic"))
    elif negrito:
        sufixos.extend(("Bold", "bold"))
    elif italico:
        sufixos.extend(("Italic", "italic"))
    else:
        sufixos.extend(("Regular", "regular", "Medium", "Book"))
    nomes = []
    for sufixo in sufixos:
        nomes.extend(
            (
                f"{familia}-{sufixo}.ttf",
                f"{familia}{sufixo}.ttf",
                f"{chave}-{sufixo.lower()}.ttf",
                f"{familia} {sufixo}.ttf",
            )
        )
    if familia == "Arial":
        nomes.extend(
            (
                "LiberationSans-Bold.ttf" if negrito else "LiberationSans-Regular.ttf",
                "Arial Bold.ttf" if negrito else "Arial.ttf",
                "arialbd.ttf" if negrito else "arial.ttf",
            )
        )
    vistos: set[Path] = set()
    for pasta in CAMINHOS_FONTE:
        if not pasta.is_dir():
            continue
        for nome in nomes:
            caminho = pasta / nome
            if caminho in vistos:
                continue
            vistos.add(caminho)
            if caminho.is_file():
                return caminho
        try:
            for arquivo in pasta.rglob("*.ttf"):
                if chave in arquivo.stem.lower().replace(" ", "").replace("-", ""):
                    peso_ok = ("bold" in arquivo.stem.lower()) == negrito or not negrito
                    if peso_ok:
                        return arquivo
        except OSError:
            continue
    return None


def _registrar_fontes() -> dict[str, str]:
    """Devolve nomes de fonte ReportLab para título e corpo."""
    titulo = "Helvetica-Bold"
    corpo = "Helvetica"
    corpo_negrito = "Helvetica-Bold"
    for familia in FONTES_TITULO:
        arquivo = _procurar_ttf(familia, negrito=True) or _procurar_ttf(familia)
        if arquivo:
            pdfmetrics.registerFont(TTFont("ScoutTitulo", str(arquivo)))
            titulo = "ScoutTitulo"
            break
    for familia in FONTES_CORPO:
        regular = _procurar_ttf(familia, negrito=False)
        negrito = _procurar_ttf(familia, negrito=True)
        if regular:
            pdfmetrics.registerFont(TTFont("ScoutCorpo", str(regular)))
            corpo = "ScoutCorpo"
            if negrito:
                pdfmetrics.registerFont(TTFont("ScoutCorpoBold", str(negrito)))
                corpo_negrito = "ScoutCorpoBold"
            else:
                corpo_negrito = corpo
            break
    if corpo == "Helvetica":
        liberation = Path("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")
        liberation_b = Path("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf")
        if liberation.is_file():
            pdfmetrics.registerFont(TTFont("ScoutCorpo", str(liberation)))
            corpo = "ScoutCorpo"
            if liberation_b.is_file():
                pdfmetrics.registerFont(TTFont("ScoutCorpoBold", str(liberation_b)))
                corpo_negrito = "ScoutCorpoBold"
            if titulo == "Helvetica-Bold" and liberation_b.is_file():
                pdfmetrics.registerFont(TTFont("ScoutTitulo", str(liberation_b)))
                titulo = "ScoutTitulo"
    return {"titulo": titulo, "corpo": corpo, "corpo_negrito": corpo_negrito}


def logo_para_pdf() -> ImageReader | None:
    """Recorta o padding preto do PNG oficial e deixa o fundo transparente."""
    if not LOGO.is_file():
        return None
    imagem = Image.open(LOGO).convert("RGBA")
    pixels = imagem.load()
    largura, altura = imagem.size
    for y in range(altura):
        for x in range(largura):
            r, g, b, a = pixels[x, y]
            if r < 18 and g < 18 and b < 18:
                pixels[x, y] = (r, g, b, 0)
    caixa = imagem.getbbox()
    if caixa:
        imagem = imagem.crop(caixa)
    buffer = io.BytesIO()
    imagem.save(buffer, format="PNG")
    buffer.seek(0)
    return ImageReader(buffer)


def valor_medido(valor, campo: str | None = None, nao_medido: set[str] | None = None) -> str:
    """Texto da célula. Ausente, nulo ou listado como não medido fica vazio, nunca zero."""
    if campo and nao_medido and campo in nao_medido:
        return VAZIO
    if valor is None or valor == "":
        return VAZIO
    return str(valor)


def celula_jogador(jogador: dict, coluna: str, nao_medido: set[str]) -> str:
    if coluna == "passes":
        return VAZIO
    if coluna in nao_medido:
        return VAZIO
    if coluna not in jogador:
        return VAZIO
    return valor_medido(jogador.get(coluna), coluna, nao_medido)


def _texto_hardware(execucao: dict) -> str:
    if execucao.get("hardware") == "cpu" and not execucao.get("gpu"):
        hardware = "CPU, sem GPU"
    else:
        hardware = str(execucao.get("hardware") or "")
    if execucao.get("kaggle_usado"):
        kaggle = "Kaggle entrou nesta corrida."
    else:
        kaggle = "Kaggle não entrou."
    return f"{hardware}. {kaggle}"


def _texto_corte(corte: dict) -> str:
    if corte.get("metodo_usado") == "relogio_fixo":
        minutos = corte["duracao_trecho_s"] // 60
        fala = (
            "Esse corte pode cair no meio da fala."
            if corte.get("pode_cair_no_meio_da_fala")
            else "Esse corte não cai no meio da fala."
        )
        reprocessado = (
            "Este jogo foi reprocessado."
            if corte.get("jogo_reprocessado")
            else "A fronteira de fala está proposta e este jogo não foi reprocessado."
        )
        return (
            f"{corte['trechos']} trechos de {minutos} min, por relógio. "
            f"{fala} {reprocessado}"
        )
    metodo = corte.get("metodo_usado") or ""
    return f"Método: {metodo}." if metodo else ""


class RelatorioPdf:
    def __init__(self, destino: Path, documento: dict):
        self.destino = destino
        self.doc = documento
        self.nao_medido = set(documento.get("nao_medido") or [])
        self.fontes = _registrar_fontes()
        self.logo = logo_para_pdf()
        self.c = canvas.Canvas(str(destino), pagesize=PAGE_SIZE)
        self.c.setTitle(f"{MARCA} — {documento['jogo']['rotulo']}")
        self.c.setAuthor(MARCA)
        self.pagina = 0
        self.y = 0.0

    def gerar(self) -> Path:
        self._nova_pagina()
        self._cabecalho()
        self._bloco_corrida()
        self._totais()
        self._rastreios_por_cor()
        self._jogadores()
        self._estimativa_e_nao_medido()
        self._fonte()
        self._rodape()
        self.c.save()
        return self.destino

    def _nova_pagina(self) -> None:
        if self.pagina:
            self._rodape()
            self.c.showPage()
        self.pagina += 1
        self.c.setFillColorRGB(*_hex_rgb(FUNDO))
        self.c.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
        self.y = PAGE_H - MARGIN

    def _precisa(self, altura: float) -> None:
        if self.y - altura < RODAPE_Y + 1.5 * mm:
            self._nova_pagina()
            self._cabecalho(compacto=True)

    def _cabecalho(self, compacto: bool = False) -> None:
        logo_h = 16 * mm if not compacto else 11 * mm
        logo_w = logo_h
        if self.logo is not None:
            iw, ih = self.logo.getSize()
            logo_w = logo_h * (iw / max(ih, 1))
            self.c.drawImage(
                self.logo,
                MARGIN,
                self.y - logo_h,
                width=logo_w,
                height=logo_h,
                mask="auto",
                preserveAspectRatio=True,
                anchor="sw",
            )
        texto_x = MARGIN + logo_w + 4 * mm
        self.c.setFillColorRGB(*_hex_rgb(CIANO))
        self.c.setFont(self.fontes["titulo"], 9)
        self.c.drawString(texto_x, self.y - 5.5 * mm, "RELATÓRIO TÉCNICO · ASSISTENTE WHATSAPP")
        self.c.setFillColorRGB(*_hex_rgb(BRANCO))
        self.c.setFont(self.fontes["titulo"], 17 if not compacto else 12)
        self.c.drawString(texto_x, self.y - 12.5 * mm, self.doc["jogo"]["rotulo"])
        if not compacto:
            self.c.setFillColorRGB(*_hex_rgb(TEXTO_SECUNDARIO))
            self.c.setFont(self.fontes["corpo"], 8.5)
            self.c.drawString(texto_x, self.y - 17.5 * mm, f"{MARCA}  ·  {FRASE_CABECALHO}")
        self.y -= (20 * mm if not compacto else 14 * mm)
        self.c.setStrokeColorRGB(*_hex_rgb(CIANO))
        self.c.setLineWidth(1.2)
        self.c.line(MARGIN, self.y, PAGE_W - MARGIN, self.y)
        self.y -= 6 * mm

    def _secao(self, titulo: str) -> None:
        self._precisa(10 * mm)
        self.c.setFillColorRGB(*_hex_rgb(CIANO))
        self.c.setFont(self.fontes["titulo"], 11)
        self.c.drawString(MARGIN, self.y, titulo.upper())
        self.y -= 4.8 * mm

    def _paragrafo(self, texto: str, tamanho: float = 9.5, cor: str = BRANCO) -> None:
        self.c.setFont(self.fontes["corpo"], tamanho)
        max_w = PAGE_W - 2 * MARGIN
        palavras = texto.split()
        linha = ""
        linhas: list[str] = []
        for palavra in palavras:
            tentativa = palavra if not linha else f"{linha} {palavra}"
            if self.c.stringWidth(tentativa, self.fontes["corpo"], tamanho) <= max_w:
                linha = tentativa
            else:
                if linha:
                    linhas.append(linha)
                linha = palavra
        if linha:
            linhas.append(linha)
        self._precisa(len(linhas) * 4.6 * mm + 0.8 * mm)
        self.c.setFillColorRGB(*_hex_rgb(cor))
        self.c.setFont(self.fontes["corpo"], tamanho)
        for item in linhas:
            self.c.drawString(MARGIN, self.y, item)
            self.y -= 4.6 * mm
        self.y -= 0.8 * mm

    def _bloco_corrida(self) -> None:
        self._secao("Corrida")
        jogo = self.doc["jogo"]
        baixado = "vídeo baixado" if jogo.get("baixado") else "vídeo não baixado"
        self._paragrafo(f"{jogo['rotulo']} · {baixado}")
        self._paragrafo(_texto_hardware(self.doc["execucao"]), cor=TEXTO_SECUNDARIO)
        self._secao("Cortes")
        self._paragrafo(_texto_corte(self.doc["corte"]))

    def _card(self, x: float, y: float, w: float, h: float, rotulo: str, valor: str, nota: str) -> None:
        self.c.setFillColorRGB(*_hex_rgb(CARD))
        self.c.setStrokeColorRGB(*_hex_rgb(BORDA))
        self.c.setLineWidth(0.6)
        self.c.roundRect(x, y - h, w, h, 3, fill=1, stroke=1)
        self.c.setFillColorRGB(*_hex_rgb(CIANO))
        self.c.rect(x, y - 1.2 * mm, w, 1.2 * mm, fill=1, stroke=0)
        self.c.setFillColorRGB(*_hex_rgb(TEXTO_SECUNDARIO))
        self.c.setFont(self.fontes["corpo"], 7.5)
        self.c.drawString(x + 3.5 * mm, y - 6.5 * mm, rotulo.upper())
        if valor:
            self.c.setFillColorRGB(*_hex_rgb(BRANCO))
            self.c.setFont(self.fontes["titulo"], 17)
            self.c.drawString(x + 3.5 * mm, y - 14.8 * mm, valor)
        self.c.setFillColorRGB(*_hex_rgb(TEXTO_SECUNDARIO))
        self.c.setFont(self.fontes["corpo"], 7.5)
        self.c.drawString(x + 3.5 * mm, y - 18.8 * mm, nota)

    def _totais(self) -> None:
        self._secao("Totais medidos")
        medido = self.doc["medido"]
        cards = [
            (
                "Detecções",
                valor_medido(medido.get("deteccoes_texto") or medido.get("deteccoes"), "deteccoes", self.nao_medido),
                "mesmo relato, não é recontagem",
            ),
            (
                "Bola nos quadros",
                valor_medido(medido.get("bola_nos_quadros"), "bola_nos_quadros", self.nao_medido),
                "bola vista, não é posse",
            ),
            (
                "Rastreios",
                valor_medido(medido.get("rastreios"), "rastreios", self.nao_medido),
                "rastreio não é jogador",
            ),
            (
                "Placar",
                valor_medido(None, "placar", self.nao_medido),
                "só muda com o técnico",
            ),
            (
                "Gols",
                valor_medido(None, "gols", self.nao_medido),
                "só muda com o técnico",
            ),
        ]
        gap = 3 * mm
        n = len(cards)
        w = (PAGE_W - 2 * MARGIN - gap * (n - 1)) / n
        h = 21.5 * mm
        self._precisa(h + 5 * mm)
        x = MARGIN
        for rotulo, valor, nota in cards:
            self._card(x, self.y, w, h, rotulo, valor, nota)
            x += w + gap
        self.y -= h + 5 * mm

    def _rastreios_por_cor(self) -> None:
        self._secao("Rastreios por cor de camisa")
        cores = self.doc["medido"].get("rastreios_por_cor") or {}
        if not cores:
            self._paragrafo(LEGENDA_VAZIO, cor=TEXTO_SECUNDARIO)
            return
        total = self.doc["medido"].get("rastreios") or 0
        linha_h = 7.4 * mm
        self._precisa(len(CORES) * linha_h + 5 * mm)
        barra_x = MARGIN + 42 * mm
        barra_w = PAGE_W - MARGIN - barra_x - 22 * mm
        for chave, rotulo in CORES:
            if chave not in cores:
                valor_txt = VAZIO
                frac = 0
            else:
                valor_txt = str(cores[chave])
                frac = (cores[chave] / total) if total else 0
            self.c.setFillColorRGB(*_hex_rgb(BRANCO))
            self.c.setFont(self.fontes["corpo"], 8.5)
            self.c.drawString(MARGIN, self.y - 4.6 * mm, rotulo)
            self.c.setFillColorRGB(*_hex_rgb(PRETO))
            self.c.roundRect(barra_x, self.y - 6.1 * mm, barra_w, 4.6 * mm, 1.5, fill=1, stroke=0)
            if frac:
                self.c.setFillColorRGB(*_hex_rgb(CIANO))
                self.c.roundRect(barra_x, self.y - 6.1 * mm, max(barra_w * frac, 1.5 * mm), 4.6 * mm, 1.5, fill=1, stroke=0)
            self.c.setFillColorRGB(*_hex_rgb(CIANO))
            self.c.setFont(self.fontes["corpo_negrito"], 10)
            if valor_txt:
                self.c.drawRightString(PAGE_W - MARGIN, self.y - 4.6 * mm, valor_txt)
            self.y -= linha_h
        self.y -= 2 * mm
        self._paragrafo(
            "Contagem de rastreio por cor. Sem o técnico dizer a cor do time, nada vira atleta.",
            cor=TEXTO_SECUNDARIO,
        )

    def _jogadores(self) -> None:
        self._secao("Por jogador")
        cabecalhos = [ROTULOS_JOGADOR[coluna] for coluna in COLUNAS_PDF]
        jogadores = self.doc.get("jogadores") or []
        if jogadores:
            linhas = [
                [celula_jogador(jogador, coluna, self.nao_medido) for coluna in COLUNAS_PDF]
                for jogador in jogadores
            ]
        else:
            linhas = [[VAZIO] * len(COLUNAS_PDF)]
        self._tabela(cabecalhos, linhas)
        if not jogadores:
            rastreios = self.doc["medido"].get("rastreios")
            if rastreios is None:
                nota = "Nenhuma linha de atleta. Rastreio não foi reunido em jogador."
            else:
                nota = (
                    f"Nenhuma linha de atleta. Os {rastreios} rastreios "
                    "não foram reunidos em jogador."
                )
            self._paragrafo(nota, cor=TEXTO_SECUNDARIO)
        else:
            self._paragrafo(
                "Linhas só com o que a corrida mediu. Passe fica fora do PDF do MVP.",
                cor=TEXTO_SECUNDARIO,
            )

    def _tabela(self, cabecalhos: list[str], linhas: list[list[str]]) -> None:
        cols = len(cabecalhos)
        largura = PAGE_W - 2 * MARGIN
        col_w = largura / cols
        row_h = 7.4 * mm
        self._precisa(row_h * (1 + min(len(linhas), 3)) + 2 * mm)

        def desenhar_cabecalho() -> None:
            self.c.setFillColorRGB(*_hex_rgb(PRETO))
            self.c.rect(MARGIN, self.y - row_h, largura, row_h, fill=1, stroke=0)
            self.c.setFillColorRGB(*_hex_rgb(CIANO))
            self.c.setFont(self.fontes["corpo_negrito"], 7)
            for i, titulo in enumerate(cabecalhos):
                self.c.drawString(MARGIN + i * col_w + 1.5 * mm, self.y - 5.2 * mm, titulo)
            self.y -= row_h

        desenhar_cabecalho()
        for indice, linha in enumerate(linhas):
            if self.y - row_h < RODAPE_Y + 1.5 * mm:
                self._nova_pagina()
                self._cabecalho(compacto=True)
                desenhar_cabecalho()
            fundo = CARD
            self.c.setFillColorRGB(*_hex_rgb(fundo))
            self.c.rect(MARGIN, self.y - row_h, largura, row_h, fill=1, stroke=0)
            self.c.setStrokeColorRGB(*_hex_rgb(BORDA))
            self.c.setLineWidth(0.3)
            self.c.line(MARGIN, self.y - row_h, PAGE_W - MARGIN, self.y - row_h)
            self.c.setFillColorRGB(*_hex_rgb(BRANCO))
            self.c.setFont(self.fontes["corpo"], 8)
            for i, celula in enumerate(linha):
                texto = celula
                max_cel = col_w - 3 * mm
                while texto and self.c.stringWidth(texto, self.fontes["corpo"], 8) > max_cel:
                    texto = texto[:-1]
                if texto != celula and len(texto) > 1:
                    texto = texto[:-1] + "…"
                if texto:
                    self.c.drawString(MARGIN + i * col_w + 1.5 * mm, self.y - 5.2 * mm, texto)
            self.y -= row_h
        self.y -= 4 * mm

    def _estimativa_e_nao_medido(self) -> None:
        self._secao("Estimativa")
        estimativa = self.doc.get("estimativa") or {}
        if estimativa:
            linhas = [[chave, str(valor), "estimativa"] for chave, valor in estimativa.items()]
            self._tabela(["Campo", "Valor", "Tipo"], linhas)
        else:
            self._paragrafo("Nenhuma nesta corrida.")

        self._secao("Não medido")
        campos = self.doc.get("nao_medido") or []
        if not campos:
            self._paragrafo("Nada listado.")
            return
        rotulos = {
            "jogador": "Jogador",
            "numero": "Número",
            "time_do_app": "Time do app",
            "posse_s": "Posse (s)",
            "tempo_bola_s": "Tempo de bola (s)",
            "passes": "Passes",
            "trocas": "Trocas",
            "desarmes": "Desarmes",
            "disputas": "Disputas",
            "gols": "Gols",
            "placar": "Placar",
            "fronteira_de_fala": "Fronteira de fala",
        }
        nomes = [rotulos.get(campo, campo) for campo in campos]
        self._paragrafo(", ".join(nomes) + ".")
        self._paragrafo(LEGENDA_VAZIO, cor=TEXTO_SECUNDARIO)

    def _fonte(self) -> None:
        fonte = (self.doc.get("fonte") or "").strip()
        contrato = self.doc.get("contrato_detector") or {}
        linhas = []
        if fonte:
            linhas.append(fonte)
        if contrato:
            entregue = "entregue" if contrato.get("arquivo_entregue") else "não entregue nesta corrida"
            linhas.append(
                f"Contrato {contrato.get('versao', '')} (PR #{contrato.get('pr', '')}): {entregue}."
            )
        if not linhas:
            return
        self.y -= 1.5 * mm
        self._paragrafo(" ".join(linhas), tamanho=8.5, cor=TEXTO_SECUNDARIO)

    def _rodape(self) -> None:
        self.c.setStrokeColorRGB(*_hex_rgb(BORDA))
        self.c.setLineWidth(0.4)
        self.c.line(MARGIN, 10 * mm, PAGE_W - MARGIN, 10 * mm)
        rodape_logo_w = 8 * mm
        if self.logo is not None:
            iw, ih = self.logo.getSize()
            rodape_logo_h = 7 * mm
            rodape_logo_w = rodape_logo_h * (iw / max(ih, 1))
            self.c.drawImage(
                self.logo,
                MARGIN,
                2.4 * mm,
                width=rodape_logo_w,
                height=rodape_logo_h,
                mask="auto",
                preserveAspectRatio=True,
                anchor="sw",
            )
        self.c.setFillColorRGB(*_hex_rgb(TEXTO_SECUNDARIO))
        self.c.setFont(self.fontes["corpo"], 7.5)
        self.c.drawString(MARGIN + rodape_logo_w + 2 * mm, 5 * mm, f"{MARCA}  ·  {SITE}")
        self.c.drawRightString(PAGE_W - MARGIN, 5 * mm, f"{self.pagina}")


def gerar_pdf(documento: dict, destino: Path | str) -> Path:
    arquivo = Path(destino)
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    return RelatorioPdf(arquivo, documento).gerar()


def gerar_de_arquivo(origem: Path | str, destino: Path | str) -> Path:
    return gerar_pdf(carregar(origem), destino)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Gera o PDF do relatório a partir da saída v1.")
    parser.add_argument("arquivo", type=Path, help="JSON scout21.assistente.saida.v1")
    parser.add_argument(
        "--out",
        type=Path,
        help="PDF de destino. Padrão: mesmo nome do JSON, com sufixo .pdf",
    )
    args = parser.parse_args(argv)
    destino = args.out or args.arquivo.with_suffix(".pdf")
    caminho = gerar_de_arquivo(args.arquivo, destino)
    print(caminho)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
