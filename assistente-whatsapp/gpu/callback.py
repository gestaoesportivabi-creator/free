"""Callback do worker. Cabeçalho com segredo. Não é rota pública.

Idempotente: segundo aviso de um job já pronto não dispara GPU de novo
e não soma custo outra vez.
"""

from __future__ import annotations

import hmac
from typing import Mapping

from gpu.constantes import CALLBACK_HEADER, STATUS_ANALISANDO, STATUS_PRONTO
from gpu.fila import FilaAnalises, FilaError
from gpu.orcamento import OrcamentoTelefones


class CallbackError(ValueError):
    def __init__(self, motivo: str, status_http: int = 400) -> None:
        super().__init__(motivo)
        self.motivo = motivo
        self.status_http = status_http


def _segredo_ok(recebido: str, esperado: str) -> bool:
    if not esperado:
        return False
    return hmac.compare_digest(recebido.encode("utf-8"), esperado.encode("utf-8"))


def receber_callback(
    *,
    job_id: str,
    headers: Mapping[str, str],
    corpo: dict,
    fila: FilaAnalises,
    orcamento: OrcamentoTelefones,
    segredo: str,
) -> dict:
    informado = ""
    for chave, valor in headers.items():
        if chave.lower() == CALLBACK_HEADER.lower():
            informado = str(valor or "")
            break
    if not _segredo_ok(informado, segredo):
        raise CallbackError("assinatura_invalida", 401)

    job = fila.obter(job_id)
    if job is None:
        raise CallbackError("job_desconhecido", 404)

    if job.status == STATUS_PRONTO:
        return {
            "ok": True,
            "idempotente": True,
            "job_id": job_id,
            "status": STATUS_PRONTO,
            "gpu_usd_gasto": orcamento.gasto(job.telefone),
        }

    if job.status != STATUS_ANALISANDO:
        raise CallbackError("job_nao_aguarda_callback", 409)

    if not isinstance(corpo, dict):
        raise CallbackError("corpo_invalido", 400)

    falhou = bool(corpo.get("falhou"))
    if falhou:
        fila.marcar_falhou(job_id, str(corpo.get("erro") or "worker_falhou"))
        orcamento.liberar(job.telefone, job.gpu_usd_estimado)
        return {
            "ok": True,
            "idempotente": False,
            "job_id": job_id,
            "status": "falhou",
            "consome_clipe": False,
            "gpu_usd_gasto": orcamento.gasto(job.telefone),
        }

    usd_real = corpo.get("gpu_usd")
    if usd_real is None:
        usd_real = job.gpu_usd_estimado
    try:
        usd_real = float(usd_real)
    except (TypeError, ValueError) as erro:
        raise CallbackError("gpu_usd_invalido", 400) from erro
    if usd_real < 0:
        raise CallbackError("gpu_usd_invalido", 400)

    resultado = {
        "versao_detector": corpo.get("versao_detector"),
        "metricas": corpo.get("metricas") or {},
        "hardware": "gpu",
        "gpu": True,
        "provedor": corpo.get("provedor") or "modal",
        "gpu_usd": usd_real,
    }
    try:
        fila.marcar_pronto(job_id, resultado)
    except FilaError as erro:
        raise CallbackError(str(erro), 409) from erro
    orcamento.confirmar(job.telefone, job.gpu_usd_estimado, usd_real)
    return {
        "ok": True,
        "idempotente": False,
        "job_id": job_id,
        "status": STATUS_PRONTO,
        "consome_clipe": True,
        "gpu_usd_gasto": orcamento.gasto(job.telefone),
    }
