"""Transporte HTTP do adaptador.

O padrão recusa a rede. Teste injeta mock. Chamada real só entra se
alguém passar um transporte de verdade depois, com o Bruno aprovando.
"""

from __future__ import annotations

from typing import Protocol


class RedeGpuProibida(RuntimeError):
    """Este recorte não abre socket para Modal, Kaggle nem GPU paga."""


class TransporteHttp(Protocol):
    def post(
        self,
        url: str,
        *,
        headers: dict[str, str],
        json: dict,
        timeout_s: float,
    ) -> dict: ...


class TransporteRecusado:
    """Não abre conexão. Qualquer post estoura na hora."""

    def post(
        self,
        url: str,
        *,
        headers: dict[str, str],
        json: dict,
        timeout_s: float,
    ) -> dict:
        raise RedeGpuProibida(
            "rede de GPU recusada neste recorte; use mock ou fallback"
        )
