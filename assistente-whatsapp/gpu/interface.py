"""Contrato do worker de GPU. Qualquer provedor entra por esta porta."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Protocol


@dataclass(frozen=True)
class PedidoGpu:
    job_id: str
    telefone: str
    video_ref: str
    duracao_s: float
    callback_url: str
    gpu: str = "L4"
    arquivo_hash: str = ""


@dataclass
class AceiteGpu:
    aceito: bool
    worker_job_id: str | None = None
    motivo: str | None = None
    provedor: str = ""
    gpu: str = "L4"
    detalhe: dict = field(default_factory=dict)


class GpuWorker(Protocol):
    nome: str

    def configurado(self) -> bool: ...

    def enviar(self, pedido: PedidoGpu) -> AceiteGpu: ...


class WorkerIndisponivel(RuntimeError):
    """O worker não aceitou o job ou não respondeu ao disparo."""
