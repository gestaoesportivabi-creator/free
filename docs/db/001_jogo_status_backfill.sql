-- 001_jogo_status_backfill.sql
-- Converte jogos.status de varchar para jogo_status e preenche started/ended/finalized.
-- Rodar DEPOIS de 001_jogo_status.sql e do backup.
-- Não aplicar no preview: preview e produção são o mesmo banco.

BEGIN;

-- Contagem antes, para o Bruno conferir.
-- SELECT status, COUNT(*) FROM jogos GROUP BY 1 ORDER BY 1;

ALTER TABLE jogos
  ALTER COLUMN status DROP DEFAULT;

ALTER TABLE jogos
  ADD COLUMN IF NOT EXISTS status_novo jogo_status;

UPDATE jogos j
SET status_novo = CASE
  WHEN lower(COALESCE(j.status::text, '')) IN ('nao_executado', 'cancelada') THEN 'CANCELADA'::jogo_status
  WHEN lower(COALESCE(j.status::text, '')) IN ('encerrado', 'finalizada') THEN 'FINALIZADA'::jogo_status
  WHEN (j.lineup -> 'clockSnapshot' ->> 'state') = 'INTERVALO'
       AND lower(COALESCE(j.status::text, '')) IN ('em_andamento', 'intervalo', '') THEN 'INTERVALO'::jogo_status
  WHEN (j.lineup -> 'clockSnapshot' ->> 'state') = 'ENCERRADO'
       AND jsonb_typeof(j.post_match_event_log) = 'array'
       AND jsonb_array_length(j.post_match_event_log) > 0
       AND lower(COALESCE(j.status::text, '')) IN ('em_andamento', 'encerrada') THEN 'ENCERRADA'::jogo_status
  WHEN lower(COALESCE(j.status::text, '')) IN ('em_andamento', 'em_andamento')
       AND (
         (jsonb_typeof(j.post_match_event_log) = 'array' AND jsonb_array_length(j.post_match_event_log) > 0)
         OR (j.lineup -> 'clockSnapshot' ->> 'state') IN ('PRIMEIRO_TEMPO', 'SEGUNDO_TEMPO', 'SINCRONIZANDO', 'PAUSADO', 'INTERVALO', 'ENCERRADO')
       ) THEN 'EM_ANDAMENTO'::jogo_status
  WHEN lower(COALESCE(j.status::text, '')) IN ('disponivel', 'agendada', '') THEN 'AGENDADA'::jogo_status
  WHEN j.status IS NULL
       AND (j.post_match_event_log IS NULL OR j.post_match_event_log = '[]'::jsonb)
       AND COALESCE(j.gols_pro, 0) = 0
       AND COALESCE(j.gols_contra, 0) = 0 THEN 'AGENDADA'::jogo_status
  WHEN jsonb_typeof(j.post_match_event_log) = 'array'
       AND jsonb_array_length(j.post_match_event_log) > 0 THEN 'FINALIZADA'::jogo_status
  ELSE 'AGENDADA'::jogo_status
END;

-- Partida marcada em andamento sem lance e sem relógio fora do pré-jogo volta a agendada.
UPDATE jogos j
SET status_novo = 'AGENDADA'
WHERE j.status_novo = 'EM_ANDAMENTO'
  AND (j.post_match_event_log IS NULL OR j.post_match_event_log = '[]'::jsonb
       OR jsonb_typeof(j.post_match_event_log) <> 'array'
       OR jsonb_array_length(j.post_match_event_log) = 0)
  AND COALESCE(j.lineup -> 'clockSnapshot' ->> 'state', 'PRE_JOGO') IN ('PRE_JOGO', '');

UPDATE jogos
SET
  started_at = CASE
    WHEN status_novo IN ('EM_ANDAMENTO', 'INTERVALO', 'ENCERRADA', 'FINALIZADA')
      THEN COALESCE(started_at, created_at AT TIME ZONE 'UTC')
    ELSE started_at
  END,
  ended_at = CASE
    WHEN status_novo IN ('ENCERRADA', 'FINALIZADA')
      THEN COALESCE(ended_at, created_at AT TIME ZONE 'UTC')
    ELSE ended_at
  END,
  finalized_at = CASE
    WHEN status_novo = 'FINALIZADA'
      THEN COALESCE(finalized_at, created_at AT TIME ZONE 'UTC')
    ELSE finalized_at
  END;

ALTER TABLE jogos DROP COLUMN status;
ALTER TABLE jogos RENAME COLUMN status_novo TO status;
ALTER TABLE jogos
  ALTER COLUMN status SET DEFAULT 'AGENDADA'::jogo_status,
  ALTER COLUMN status SET NOT NULL;

-- DROP COLUMN status apaga o índice criado em 001_jogo_status.sql.
CREATE INDEX IF NOT EXISTS jogos_equipe_id_status_idx
  ON jogos (equipe_id, status);

-- SELECT status, COUNT(*) FROM jogos GROUP BY 1 ORDER BY 1;

COMMIT;
