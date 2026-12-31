"""Identidade visual do Scout 21, tirada só do repositório.

Logo: 21Scoutpro/public/public-logo.png.png (mesmo arquivo de exportScoutPdf.ts).
Cores: fundo #09090b (docs do assistente e --bg-secondary-dark), preto #000000,
ciano #00f0ff, branco #ffffff, texto secundário #a1a1aa, borda #27272a.
Tipografia do app: Montserrat, Oswald, DM Sans (index.html / index.css).
Os PDF do produto (jsPDF) usam Helvetica quando essas famílias não estão no arquivo.
"""

from __future__ import annotations

from pathlib import Path

RAIZ_REPO = Path(__file__).resolve().parents[1]
LOGO = RAIZ_REPO / "21Scoutpro" / "public" / "public-logo.png.png"

FUNDO = "#09090b"
PRETO = "#000000"
CIANO = "#00f0ff"
BRANCO = "#ffffff"
TEXTO_SECUNDARIO = "#a1a1aa"
BORDA = "#27272a"
CARD = "#000000"

MARCA = "SCOUT21"
SITE = "scout21.com.br"
FRASE_CABECALHO = "Gestão esportiva baseada em dados para decisões vencedoras."

# Famílias já usadas no app. Sem arquivo no repositório: o gerador cai no
# Helvetica dos PDF jsPDF, ou em Liberation Sans (métrica de Arial) se existir.
FONTES_TITULO = (
    "Montserrat",
    "Oswald",
    "Arial Black",
    "Arial",
)
FONTES_CORPO = (
    "Montserrat",
    "DM Sans",
    "Calibri",
    "Arial",
)

CAMINHOS_FONTE = (
    Path("/usr/share/fonts/truetype/montserrat"),
    Path("/usr/share/fonts/truetype/oswald"),
    Path("/usr/share/fonts/truetype/liberation"),
    Path("/usr/share/share/fonts/truetype/liberation"),
    Path("/usr/local/share/fonts"),
    Path.home() / ".local/share/fonts",
    Path("/Library/Fonts"),
    Path("/System/Library/Fonts/Supplemental"),
    Path("C:/Windows/Fonts"),
)
