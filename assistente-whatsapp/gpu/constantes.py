"""Números do adaptador de GPU. Preço de lista do plano, não medição."""

from __future__ import annotations

GPU_MODELO = "L4"
GPU_PROVEDOR = "modal"
GPU_PARALELO_MAX = 2
GPU_TIMEOUT_S = 120.0
# US$ 0,000206/s na L4 (plano, 05/12/2026). A estimativa do clipe usa o
# cenário "porta ingênua": cerca de US$ 0,04 por minuto de vídeo.
GPU_USD_POR_S_L4 = 0.000206
ESTIMATIVA_USD_POR_MIN_VIDEO = 0.04
PARTIDA_FRIA_USD = 0.02
CALLBACK_HEADER = "X-Video-Worker-Secret"
CALLBACK_CAMINHO = "/api/internal/video-analises/{job_id}/resultado"

STATUS_RECEBIDO = "recebido"
STATUS_NA_FILA = "na_fila"
STATUS_ANALISANDO = "analisando"
STATUS_PRONTO = "pronto"
STATUS_FALHOU = "falhou"
STATUS_FALLBACK = "fallback"

STATUS_FINAIS = frozenset({STATUS_PRONTO, STATUS_FALHOU, STATUS_FALLBACK})
