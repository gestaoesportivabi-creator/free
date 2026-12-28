"""Corte de vídeo e áudio na fronteira da fala.

Proposta. Não abre arquivo, não baixa jogo e não mede o Joinville x Jaraguá
de novo. Quem chama informa a duração e os intervalos em que há fala.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Fala:
    inicio_s: float
    fim_s: float

    def __post_init__(self) -> None:
        if self.inicio_s < 0 or self.fim_s < self.inicio_s:
            raise ValueError("intervalo de fala inválido")


@dataclass(frozen=True)
class Corte:
    t_s: float
    motivo: str


def propor_cortes(
    duracao_s: float,
    falas: list[Fala] | None = None,
    alvo_s: float = 300.0,
    silencio_min_s: float = 0.35,
) -> list[Corte]:
    """Devolve cortes que caem no silêncio.

    O alvo (5 min na corrida do dia 5) é o tamanho desejado do trecho, não
    uma lâmina. Se esse instante cai na fala, ou num silêncio mais curto
    que ``silencio_min_s``, o corte anda até o primeiro silêncio longo o
    bastante e entra ``silencio_min_s / 2`` depois do fim da fala. Se a
    fala segue até o fim do arquivo, não há corte.
    """

    if duracao_s <= 0:
        raise ValueError("duração tem que ser positiva")
    if alvo_s <= 0:
        raise ValueError("alvo tem que ser positivo")
    if silencio_min_s < 0:
        raise ValueError("silêncio mínimo não pode ser negativo")

    margem = silencio_min_s / 2
    gaps = _silencios(falas or [], duracao_s)
    cortes: list[Corte] = []
    cursor = 0.0

    while True:
        alvo = cursor + alvo_s
        if alvo >= duracao_s:
            break
        ponto = _ponto_no_silencio(alvo, cursor, duracao_s, gaps, margem)
        if ponto is None:
            break
        ponto = round(ponto, 3)
        if ponto <= cursor or ponto >= duracao_s:
            break
        cortes.append(Corte(t_s=ponto, motivo="silencio"))
        cursor = ponto
    return cortes


def cai_na_fala(t_s: float, falas: list[Fala]) -> bool:
    return any(fala.inicio_s <= t_s <= fala.fim_s for fala in falas)


def _silencios(falas: list[Fala], duracao_s: float) -> list[tuple[float, float]]:
    pedacos: list[Fala] = []
    for fala in falas:
        inicio = max(0.0, min(fala.inicio_s, duracao_s))
        fim = max(0.0, min(fala.fim_s, duracao_s))
        if fim > inicio:
            pedacos.append(Fala(inicio, fim))
    pedacos.sort(key=lambda item: (item.inicio_s, item.fim_s))

    fundidas: list[Fala] = []
    for fala in pedacos:
        if not fundidas or fala.inicio_s > fundidas[-1].fim_s:
            fundidas.append(fala)
            continue
        anterior = fundidas[-1]
        fundidas[-1] = Fala(anterior.inicio_s, max(anterior.fim_s, fala.fim_s))

    gaps: list[tuple[float, float]] = []
    cursor = 0.0
    for fala in fundidas:
        if fala.inicio_s > cursor:
            gaps.append((cursor, fala.inicio_s))
        cursor = max(cursor, fala.fim_s)
    if cursor < duracao_s:
        gaps.append((cursor, duracao_s))
    return gaps


def _ponto_no_silencio(
    alvo: float,
    cursor: float,
    duracao_s: float,
    gaps: list[tuple[float, float]],
    margem: float,
) -> float | None:
    for inicio, fim in gaps:
        ini_legal = inicio + (margem if inicio > 0 else 0.0)
        fim_legal = fim - (margem if fim < duracao_s else 0.0)
        if fim_legal < ini_legal - 1e-9:
            continue
        if fim_legal < ini_legal:
            fim_legal = ini_legal
        if cursor < alvo < duracao_s and ini_legal <= alvo <= fim_legal:
            return alvo
        if cursor < ini_legal < duracao_s and ini_legal >= alvo:
            return ini_legal
    return None
