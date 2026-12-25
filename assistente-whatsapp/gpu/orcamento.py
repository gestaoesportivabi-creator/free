"""Teto de GPU em memória: US$ 2 por telefone.

Reserva o estimado na hora do disparo, para dois jobs juntos não
passarem do teto. Job que falha ou cai no fallback libera a reserva.
Não grava banco.
"""

from __future__ import annotations

from defaults import GPU_TETO_USD_POR_TELEFONE
from gpu.constantes import ESTIMATIVA_USD_POR_MIN_VIDEO, PARTIDA_FRIA_USD


class OrcamentoError(ValueError):
    pass


def estimar_usd(duracao_s: float) -> float:
    if duracao_s <= 0:
        raise OrcamentoError("duração tem que ser positiva")
    minutos = duracao_s / 60.0
    return round(PARTIDA_FRIA_USD + minutos * ESTIMATIVA_USD_POR_MIN_VIDEO, 6)


class OrcamentoTelefones:
    def __init__(self, teto_usd: float = GPU_TETO_USD_POR_TELEFONE) -> None:
        if teto_usd <= 0:
            raise OrcamentoError("teto tem que ser positivo")
        self.teto_usd = float(teto_usd)
        self._gasto: dict[str, float] = {}
        self._reservado: dict[str, float] = {}

    def gasto(self, telefone: str) -> float:
        return float(self._gasto.get(telefone, 0.0))

    def reservado(self, telefone: str) -> float:
        return float(self._reservado.get(telefone, 0.0))

    def comprometido(self, telefone: str) -> float:
        return self.gasto(telefone) + self.reservado(telefone)

    def cabe(self, telefone: str, usd: float) -> bool:
        if usd < 0:
            raise OrcamentoError("orçamento não aceita valor negativo")
        return self.comprometido(telefone) + usd <= self.teto_usd + 1e-9

    def reservar(self, telefone: str, usd: float) -> bool:
        if not telefone:
            raise OrcamentoError("telefone obrigatório")
        if usd < 0:
            raise OrcamentoError("orçamento não aceita valor negativo")
        if not self.cabe(telefone, usd):
            return False
        self._reservado[telefone] = self.reservado(telefone) + usd
        return True

    def confirmar(self, telefone: str, usd_reservado: float, usd_real: float) -> None:
        if usd_reservado < 0 or usd_real < 0:
            raise OrcamentoError("orçamento não aceita valor negativo")
        atual = self.reservado(telefone)
        if usd_reservado - atual > 1e-9:
            raise OrcamentoError("reserva insuficiente para confirmar")
        self._reservado[telefone] = max(0.0, atual - usd_reservado)
        novo_gasto = self.gasto(telefone) + usd_real
        if novo_gasto > self.teto_usd + 1e-9:
            # Confirma o que cabe e não deixa o gasto passar do teto.
            novo_gasto = self.teto_usd
        self._gasto[telefone] = novo_gasto

    def liberar(self, telefone: str, usd_reservado: float) -> None:
        if usd_reservado < 0:
            raise OrcamentoError("orçamento não aceita valor negativo")
        atual = self.reservado(telefone)
        self._reservado[telefone] = max(0.0, atual - usd_reservado)
