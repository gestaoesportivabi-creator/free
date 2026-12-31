"""Portão de revisão humana antes de qualquer número ir ao scout.

Não grava banco. Não recria coluna de posse. Não mexe em clockSnapshot.
Não sobrescreve coleta existente. Passe não entra no MVP.
"""

from __future__ import annotations

from copy import deepcopy

from defaults import POSSESSION_SOURCE

CAMPOS_PROIBIDOS_SQL = (
    "possession_seconds_with",
    "possession_seconds_without",
)


class RevisaoError(ValueError):
    pass


def jogo_tem_coleta(jogo: dict | None) -> bool:
    if not jogo:
        return False
    lineup = jogo.get("lineup") if isinstance(jogo.get("lineup"), dict) else {}
    if _numero(lineup.get("possessionSecondsWith")) is not None:
        return True
    if _numero(lineup.get("possessionSecondsWithout")) is not None:
        return True
    if _numero(jogo.get("possessionSecondsWith")) is not None:
        return True
    if _numero(jogo.get("possessionSecondsWithout")) is not None:
        return True
    eventos = jogo.get("post_match_event_log")
    if isinstance(eventos, list) and len(eventos) > 0:
        return True
    fase = str(jogo.get("collection_phase") or "").strip().lower()
    if fase in {"coleta_feita", "completa", "finalizada", "pos_jogo"}:
        return True
    return False


def propor_publicacao(
    anotacao: dict,
    jogo: dict | None,
    revisao: dict | None,
) -> dict:
    """Devolve a proposta. ``gravar_banco`` é sempre falso neste MVP."""

    revisao = revisao or {}
    motivos: list[str] = []

    if revisao.get("status") != "aceito":
        motivos.append("revisao_humana_pendente")
    if not revisao.get("cor_confirmada"):
        motivos.append("cor_do_time_nao_confirmada")
    if jogo_tem_coleta(jogo):
        motivos.append("coleta_existente_nao_sobrescreve")

    lineup_atual = {}
    if jogo and isinstance(jogo.get("lineup"), dict):
        lineup_atual = deepcopy(jogo["lineup"])

    proposto = deepcopy(lineup_atual)
    posse = ((anotacao or {}).get("app") or {}).get("lineup") or {}
    with_ball = posse.get("possessionSecondsWith")
    without_ball = posse.get("possessionSecondsWithout")
    if with_ball is None or without_ball is None:
        motivos.append("posse_incompleta")
    elif "coleta_existente_nao_sobrescreve" not in motivos:
        proposto["possessionSecondsWith"] = int(with_ball)
        proposto["possessionSecondsWithout"] = int(without_ball)
        proposto["possessionSource"] = POSSESSION_SOURCE

    if "clockSnapshot" in lineup_atual:
        proposto["clockSnapshot"] = deepcopy(lineup_atual["clockSnapshot"])
    elif "clockSnapshot" in proposto:
        # A proposta não inventa relógio. Se o jogo não tinha, continua sem.
        if "clockSnapshot" not in lineup_atual:
            proposto.pop("clockSnapshot", None)

    for campo in CAMPOS_PROIBIDOS_SQL:
        proposto.pop(campo, None)

    permitido = len(motivos) == 0
    return {
        "permitido": permitido,
        "motivos": motivos,
        "gravar_banco": False,
        "escreve_jogos": False,
        "clockSnapshot_intocado": True,
        "recria_coluna_posse": False,
        "passes_publicados": False,
        "estatisticas": None,
        "lineup_proposto": proposto if permitido else None,
        "clockSnapshot_preservado": (
            deepcopy(lineup_atual.get("clockSnapshot"))
            if "clockSnapshot" in lineup_atual
            else None
        ),
    }


def _numero(valor: object) -> float | None:
    if isinstance(valor, bool) or valor is None:
        return None
    if isinstance(valor, (int, float)) and valor == valor and valor >= 0:
        return float(valor)
    return None
