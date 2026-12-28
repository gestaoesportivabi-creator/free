"""Adaptador de GPU desacoplado.

O cliente Modal L4 fala só com um transporte injetado. Sem transporte,
a rede fica recusada. Fila, callback, cota e fallback ficam neste pacote.
Não grava banco e não chama provedor pago.
"""

from gpu.callback import CallbackError, receber_callback
from gpu.fallback import aplicar_fallback
from gpu.fila import FilaAnalises, FilaError
from gpu.modal_l4 import ClienteModalL4
from gpu.orcamento import OrcamentoTelefones
from gpu.orquestrador import OrquestradorGpu
from gpu.transporte import RedeGpuProibida, TransporteRecusado

__all__ = [
    "CallbackError",
    "ClienteModalL4",
    "FilaAnalises",
    "FilaError",
    "OrcamentoTelefones",
    "OrquestradorGpu",
    "RedeGpuProibida",
    "TransporteRecusado",
    "aplicar_fallback",
    "receber_callback",
]
