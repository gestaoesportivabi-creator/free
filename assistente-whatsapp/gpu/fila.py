"""Fila em memória. Sem Redis, sem banco.

Um job por telefone. No máximo dois workers em paralelo. Job duplicado
pelo mesmo id ou pelo mesmo hash de arquivo não dispara de novo.
"""

from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass, field
from datetime import datetime, timezone

from gpu.constantes import (
    GPU_PARALELO_MAX,
    STATUS_ANALISANDO,
    STATUS_FALHOU,
    STATUS_FALLBACK,
    STATUS_FINAIS,
    STATUS_NA_FILA,
    STATUS_PRONTO,
    STATUS_RECEBIDO,
)


class FilaError(ValueError):
    pass


def _agora() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class JobAnalise:
    job_id: str
    telefone: str
    video_ref: str
    duracao_s: float
    arquivo_hash: str
    gpu_usd_estimado: float
    status: str = STATUS_RECEBIDO
    tentativa: int = 0
    erro: str | None = None
    worker_job_id: str | None = None
    resultado: dict | None = None
    fallback: dict | None = None
    criado_em: str = field(default_factory=lambda: _agora().isoformat())
    atualizado_em: str = field(default_factory=lambda: _agora().isoformat())

    def copia(self) -> dict:
        return deepcopy(self.__dict__)


class FilaAnalises:
    def __init__(self, paralelo_max: int = GPU_PARALELO_MAX) -> None:
        if paralelo_max < 1:
            raise FilaError("paralelo_max tem que ser pelo menos 1")
        self.paralelo_max = paralelo_max
        self._jobs: dict[str, JobAnalise] = {}
        self._por_hash: dict[str, str] = {}
        self._ordem: list[str] = []

    def obter(self, job_id: str) -> JobAnalise | None:
        job = self._jobs.get(job_id)
        return None if job is None else job

    def listar(self) -> list[JobAnalise]:
        return [self._jobs[job_id] for job_id in self._ordem]

    def em_voo(self) -> int:
        return sum(1 for job in self._jobs.values() if job.status == STATUS_ANALISANDO)

    def job_ativo_do_telefone(self, telefone: str) -> JobAnalise | None:
        for job in self._jobs.values():
            if job.telefone == telefone and job.status not in STATUS_FINAIS:
                return job
        return None

    def posicao(self, job_id: str) -> int | None:
        na_fila = [
            job.job_id
            for job in self.listar()
            if job.status in {STATUS_RECEBIDO, STATUS_NA_FILA}
        ]
        if job_id not in na_fila:
            return None
        return na_fila.index(job_id) + 1

    def enfileirar(self, job: JobAnalise) -> tuple[JobAnalise, bool]:
        """Devolve (job, criado). criado=False quando é duplicata."""

        if not job.job_id or not job.telefone:
            raise FilaError("job_id e telefone são obrigatórios")
        existente = self._jobs.get(job.job_id)
        if existente is not None:
            return existente, False
        if job.arquivo_hash:
            outro_id = self._por_hash.get(job.arquivo_hash)
            if outro_id:
                return self._jobs[outro_id], False
        ativo = self.job_ativo_do_telefone(job.telefone)
        if ativo is not None:
            raise FilaError("ainda estou no anterior")
        job.status = STATUS_NA_FILA
        job.atualizado_em = _agora().isoformat()
        self._jobs[job.job_id] = job
        self._ordem.append(job.job_id)
        if job.arquivo_hash:
            self._por_hash[job.arquivo_hash] = job.job_id
        return job, True

    def proximo_para_disparar(self) -> JobAnalise | None:
        if self.em_voo() >= self.paralelo_max:
            return None
        for job_id in self._ordem:
            job = self._jobs[job_id]
            if job.status == STATUS_NA_FILA:
                return job
        return None

    def marcar_analisando(self, job_id: str, worker_job_id: str | None = None) -> JobAnalise:
        job = self._exigir(job_id)
        if job.status != STATUS_NA_FILA:
            raise FilaError(f"job {job_id} não está na fila")
        job.status = STATUS_ANALISANDO
        job.tentativa += 1
        job.worker_job_id = worker_job_id
        job.atualizado_em = _agora().isoformat()
        return job

    def marcar_pronto(self, job_id: str, resultado: dict) -> JobAnalise:
        job = self._exigir(job_id)
        if job.status == STATUS_PRONTO:
            return job
        if job.status in {STATUS_FALHOU, STATUS_FALLBACK}:
            raise FilaError(f"job {job_id} já encerrou em {job.status}")
        job.status = STATUS_PRONTO
        job.resultado = deepcopy(resultado)
        job.erro = None
        job.atualizado_em = _agora().isoformat()
        return job

    def marcar_falhou(self, job_id: str, erro: str) -> JobAnalise:
        job = self._exigir(job_id)
        if job.status in STATUS_FINAIS:
            return job
        job.status = STATUS_FALHOU
        job.erro = erro
        job.atualizado_em = _agora().isoformat()
        return job

    def marcar_fallback(self, job_id: str, fallback: dict) -> JobAnalise:
        job = self._exigir(job_id)
        if job.status == STATUS_PRONTO:
            raise FilaError(f"job {job_id} já está pronto")
        if job.status == STATUS_FALLBACK:
            return job
        job.status = STATUS_FALLBACK
        job.fallback = deepcopy(fallback)
        job.erro = fallback.get("motivo")
        job.atualizado_em = _agora().isoformat()
        return job

    def _exigir(self, job_id: str) -> JobAnalise:
        job = self._jobs.get(job_id)
        if job is None:
            raise FilaError(f"job {job_id} não existe")
        return job
