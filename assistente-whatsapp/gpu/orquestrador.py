"""Orquestra cota, fila, worker, callback e fallback.

Tudo em memória. Não grava banco. Não chama rede se o worker usar o
transporte recusado. Sem resposta no prazo, cai no fallback de CPU.
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from cota import avaliar
from gpu.callback import receber_callback
from gpu.constantes import (
    CALLBACK_CAMINHO,
    GPU_TIMEOUT_S,
    STATUS_FALLBACK,
    STATUS_NA_FILA,
    STATUS_PRONTO,
)
from gpu.fallback import aplicar_fallback
from gpu.fila import FilaAnalises, FilaError, JobAnalise
from gpu.interface import GpuWorker, PedidoGpu, WorkerIndisponivel
from gpu.orcamento import OrcamentoTelefones, estimar_usd


class OrquestradorGpu:
    def __init__(
        self,
        worker: GpuWorker,
        *,
        fila: FilaAnalises | None = None,
        orcamento: OrcamentoTelefones | None = None,
        timeout_s: float = GPU_TIMEOUT_S,
        callback_base: str = "https://callback.invalido.local",
        segredo_callback: str = "",
        clipes_prontos: dict[str, int] | None = None,
    ) -> None:
        self.worker = worker
        self.fila = fila or FilaAnalises()
        self.orcamento = orcamento or OrcamentoTelefones()
        self.timeout_s = timeout_s
        self.callback_base = callback_base.rstrip("/")
        self.segredo_callback = segredo_callback
        self.clipes_prontos = clipes_prontos if clipes_prontos is not None else {}
        self._eventos: dict[str, asyncio.Event] = {}
        self.disparos = 0

    def _evento(self, job_id: str) -> asyncio.Event:
        evento = self._eventos.get(job_id)
        if evento is None:
            evento = asyncio.Event()
            self._eventos[job_id] = evento
        return evento

    def receber(
        self,
        job_id: str,
        headers: dict[str, str],
        corpo: dict,
    ) -> dict:
        resposta = receber_callback(
            job_id=job_id,
            headers=headers,
            corpo=corpo,
            fila=self.fila,
            orcamento=self.orcamento,
            segredo=self.segredo_callback,
        )
        job = self.fila.obter(job_id)
        if job is not None and job.status == STATUS_PRONTO and not resposta.get("idempotente"):
            self.clipes_prontos[job.telefone] = self.clipes_prontos.get(job.telefone, 0) + 1
        self._evento(job_id).set()
        return resposta

    async def analisar(
        self,
        *,
        job_id: str,
        telefone: str,
        video_ref: str,
        duracao_s: float,
        arquivo_hash: str,
        opted_in_at: datetime | None,
        autorizou_imagem: bool,
        agora: datetime | None = None,
    ) -> dict:
        agora = agora or datetime.now(timezone.utc)
        estimado = estimar_usd(duracao_s)
        clipes = self.clipes_prontos.get(telefone, 0)
        decisao = avaliar(
            opted_in_at=opted_in_at,
            agora=agora,
            autorizou_imagem=autorizou_imagem,
            clipes_prontos=clipes,
            gpu_usd_gasto=self.orcamento.comprometido(telefone),
            gpu_usd_estimado=estimado,
            duracao_s=duracao_s,
        )
        if not decisao["permitido"]:
            return {
                "aceito": False,
                "job_id": job_id,
                "cota": decisao,
                "status": None,
            }

        job = JobAnalise(
            job_id=job_id,
            telefone=telefone,
            video_ref=video_ref,
            duracao_s=duracao_s,
            arquivo_hash=arquivo_hash,
            gpu_usd_estimado=estimado,
        )
        try:
            job, criado = self.fila.enfileirar(job)
        except FilaError as erro:
            return {
                "aceito": False,
                "job_id": job_id,
                "motivo": "job_em_andamento",
                "texto": str(erro),
                "status": None,
            }

        if not criado:
            return {
                "aceito": True,
                "duplicado": True,
                "job_id": job.job_id,
                "status": job.status,
                "disparos": self.disparos,
            }

        if not self.orcamento.reservar(telefone, estimado):
            self.fila.marcar_falhou(job.job_id, "teto_gpu")
            return {
                "aceito": False,
                "job_id": job.job_id,
                "cota": {
                    "permitido": False,
                    "motivo": "teto_gpu",
                    "oferta": True,
                    "cobra": False,
                },
                "status": job.status,
            }

        await self._drenar()
        job = self.fila.obter(job.job_id) or job
        if job.status == STATUS_NA_FILA:
            return {
                "aceito": True,
                "job_id": job.job_id,
                "status": STATUS_NA_FILA,
                "posicao": self.fila.posicao(job.job_id),
                "duplicado": False,
            }

        try:
            await asyncio.wait_for(self._evento(job.job_id).wait(), timeout=self.timeout_s)
        except TimeoutError:
            return self._cair_fallback(job.job_id, "worker_nao_respondeu")

        job = self.fila.obter(job.job_id) or job
        if job.status == STATUS_PRONTO:
            return {
                "aceito": True,
                "job_id": job.job_id,
                "status": STATUS_PRONTO,
                "resultado": job.resultado,
                "gpu_usd_gasto": self.orcamento.gasto(telefone),
                "clipes_prontos": self.clipes_prontos.get(telefone, 0),
                "duplicado": False,
            }
        if job.status == STATUS_FALLBACK:
            return {
                "aceito": True,
                "job_id": job.job_id,
                "status": STATUS_FALLBACK,
                "fallback": job.fallback,
                "gpu_usd_gasto": self.orcamento.gasto(telefone),
                "duplicado": False,
            }
        return {
            "aceito": True,
            "job_id": job.job_id,
            "status": job.status,
            "erro": job.erro,
            "consome_clipe": False,
            "gpu_usd_gasto": self.orcamento.gasto(telefone),
            "duplicado": False,
        }

    async def _drenar(self) -> None:
        while True:
            proximo = self.fila.proximo_para_disparar()
            if proximo is None:
                return
            await self._disparar(proximo)

    async def _disparar(self, job: JobAnalise) -> None:
        # Marca analisando antes do disparo: o callback pode chegar
        # ainda dentro de enviar(), como no mock síncrono.
        self.fila.marcar_analisando(job.job_id)

        if not self.worker.configurado():
            self._cair_fallback(job.job_id, "worker_desligado")
            return

        pedido = PedidoGpu(
            job_id=job.job_id,
            telefone=job.telefone,
            video_ref=job.video_ref,
            duracao_s=job.duracao_s,
            callback_url=self.callback_base
            + CALLBACK_CAMINHO.format(job_id=job.job_id),
            arquivo_hash=job.arquivo_hash,
        )
        try:
            aceite = self.worker.enviar(pedido)
        except WorkerIndisponivel as erro:
            self._cair_fallback(job.job_id, "worker_indisponivel", str(erro))
            return

        job_atual = self.fila.obter(job.job_id)
        if job_atual is not None and job_atual.status != "analisando":
            # Callback (ou fallback) já fechou o job durante o enviar.
            if aceite.aceito:
                self.disparos += 1
                job_atual.worker_job_id = aceite.worker_job_id
            return

        if not aceite.aceito:
            self._cair_fallback(job.job_id, aceite.motivo or "worker_recusou")
            return

        self.disparos += 1
        job.worker_job_id = aceite.worker_job_id

    def _cair_fallback(
        self,
        job_id: str,
        motivo: str,
        detalhe: str | None = None,
    ) -> dict:
        job = self.fila.obter(job_id)
        if job is None:
            raise FilaError(f"job {job_id} não existe")
        if job.status == STATUS_PRONTO:
            return {
                "aceito": True,
                "job_id": job_id,
                "status": STATUS_PRONTO,
                "resultado": job.resultado,
            }
        fallback = aplicar_fallback(job_id=job_id, motivo=motivo, detalhe=detalhe)
        if job.status != STATUS_FALLBACK:
            if job.status == STATUS_NA_FILA:
                self.fila.marcar_analisando(job_id)
            self.fila.marcar_fallback(job_id, fallback)
            self.orcamento.liberar(job.telefone, job.gpu_usd_estimado)
        self._evento(job_id).set()
        job = self.fila.obter(job_id) or job
        return {
            "aceito": True,
            "job_id": job_id,
            "status": STATUS_FALLBACK,
            "fallback": job.fallback,
            "gpu_usd_gasto": self.orcamento.gasto(job.telefone),
            "consome_clipe": False,
            "duplicado": False,
        }
