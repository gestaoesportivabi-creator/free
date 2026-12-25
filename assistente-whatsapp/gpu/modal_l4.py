"""Cliente Modal L4. Monta o pedido e entrega ao transporte injetado.

Não importa o SDK da Modal. Não lê token para devolver. Sem URL, o
worker não está configurado. Sem transporte explícito, a rede é recusada.
"""

from __future__ import annotations

import os
from typing import Mapping

from gpu.constantes import CALLBACK_HEADER, GPU_MODELO, GPU_PROVEDOR, GPU_TIMEOUT_S
from gpu.interface import AceiteGpu, PedidoGpu, WorkerIndisponivel
from gpu.transporte import RedeGpuProibida, TransporteHttp, TransporteRecusado

VARIAVEIS = (
    "MODAL_TOKEN_ID",
    "MODAL_TOKEN_SECRET",
    "VIDEO_WORKER_URL",
    "VIDEO_WORKER_SECRET",
)


def _texto(origem: Mapping[str, str], chave: str) -> str:
    return str(origem.get(chave, "") or "").strip()


class ClienteModalL4:
    nome = GPU_PROVEDOR

    def __init__(
        self,
        ambiente: Mapping[str, str] | None = None,
        transporte: TransporteHttp | None = None,
        timeout_s: float = GPU_TIMEOUT_S,
    ) -> None:
        self._ambiente = dict(os.environ if ambiente is None else ambiente)
        self._transporte = TransporteRecusado() if transporte is None else transporte
        self._timeout_s = timeout_s

    def ponto(self) -> dict:
        """Diz o que está preenchido. Nunca devolve o valor do segredo."""

        preenchidas = {nome: bool(_texto(self._ambiente, nome)) for nome in VARIAVEIS}
        return {
            "variaveis": list(VARIAVEIS),
            "preenchidas": preenchidas,
            "url_preenchida": preenchidas["VIDEO_WORKER_URL"],
            "segredo_callback_preenchido": preenchidas["VIDEO_WORKER_SECRET"],
            "token_modal_preenchido": preenchidas["MODAL_TOKEN_ID"]
            and preenchidas["MODAL_TOKEN_SECRET"],
            "gpu": GPU_MODELO,
            "provedor": GPU_PROVEDOR,
            "rede_padrao": "recusada",
        }

    def configurado(self) -> bool:
        return bool(_texto(self._ambiente, "VIDEO_WORKER_URL"))

    def montar_http(self, pedido: PedidoGpu) -> dict:
        url = _texto(self._ambiente, "VIDEO_WORKER_URL")
        headers = {
            "Content-Type": "application/json",
            CALLBACK_HEADER: _texto(self._ambiente, "VIDEO_WORKER_SECRET"),
        }
        corpo = {
            "job_id": pedido.job_id,
            "telefone": pedido.telefone,
            "video_ref": pedido.video_ref,
            "duracao_s": pedido.duracao_s,
            "callback_url": pedido.callback_url,
            "gpu": GPU_MODELO,
            "arquivo_hash": pedido.arquivo_hash,
            "provedor": GPU_PROVEDOR,
        }
        return {"url": url, "headers": headers, "json": corpo}

    def enviar(self, pedido: PedidoGpu) -> AceiteGpu:
        if not self.configurado():
            return AceiteGpu(
                aceito=False,
                motivo="worker_desligado",
                provedor=GPU_PROVEDOR,
                gpu=GPU_MODELO,
            )
        http = self.montar_http(pedido)
        try:
            resposta = self._transporte.post(
                http["url"],
                headers=http["headers"],
                json=http["json"],
                timeout_s=self._timeout_s,
            )
        except RedeGpuProibida as erro:
            raise WorkerIndisponivel(str(erro)) from erro
        except Exception as erro:  # timeout, conexão, mock que falha
            raise WorkerIndisponivel(f"worker não respondeu: {erro}") from erro

        if not isinstance(resposta, dict):
            raise WorkerIndisponivel("worker devolveu resposta inválida")
        if resposta.get("aceito") is False:
            return AceiteGpu(
                aceito=False,
                motivo=str(resposta.get("motivo") or "worker_recusou"),
                provedor=GPU_PROVEDOR,
                gpu=GPU_MODELO,
            )
        worker_job_id = resposta.get("worker_job_id") or resposta.get("id") or pedido.job_id
        return AceiteGpu(
            aceito=True,
            worker_job_id=str(worker_job_id),
            provedor=GPU_PROVEDOR,
            gpu=GPU_MODELO,
        )
