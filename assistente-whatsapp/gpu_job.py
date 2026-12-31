"""Enfileira um job de GPU em dry-run. Não chama Modal nem Kaggle.

Sem VIDEO_WORKER_URL o worker está desligado e o job cai no fallback
de CPU. A rede padrão é recusada mesmo se a URL estiver preenchida.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from datetime import datetime, timezone

from gpu.modal_l4 import ClienteModalL4
from gpu.orquestrador import OrquestradorGpu


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Dry-run do adaptador de GPU. Sem rede e sem banco."
    )
    parser.add_argument("--job-id", default="dry-run")
    parser.add_argument("--telefone", default="5500000000000")
    parser.add_argument("--video", default="local://clipe.mp4")
    parser.add_argument("--duracao", type=float, default=14.0)
    parser.add_argument("--hash", default="dry-run-hash")
    args = parser.parse_args(argv)

    worker = ClienteModalL4()
    ponto = worker.ponto()
    if any("SEGREDO" in str(valor) for valor in ponto.values()):
        sys.stderr.write("ponto de configuração vazou segredo\n")
        return 1

    orquestrador = OrquestradorGpu(worker, timeout_s=0.2, segredo_callback="")
    resultado = asyncio.run(
        orquestrador.analisar(
            job_id=args.job_id,
            telefone=args.telefone,
            video_ref=args.video,
            duracao_s=args.duracao,
            arquivo_hash=args.hash,
            opted_in_at=datetime.now(timezone.utc),
            autorizou_imagem=True,
        )
    )
    json.dump(
        {"ponto": ponto, "resultado": resultado, "rede": "recusada"},
        sys.stdout,
        ensure_ascii=False,
        indent=2,
    )
    sys.stdout.write("\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
