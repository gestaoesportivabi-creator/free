-- 001_jogo_status_rollback.sql
-- Desfaz enum, marcos e índice. Recoloca varchar com os quatro valores antigos.
-- Só depois de confirmar que o backup existe.

BEGIN;

ALTER TABLE jogos
  ALTER COLUMN status DROP DEFAULT;

ALTER TABLE jogos
  ADD COLUMN IF NOT EXISTS status_antigo VARCHAR(50);

UPDATE jogos
SET status_antigo = CASE status::text
  WHEN 'FINALIZADA' THEN 'encerrado'
  WHEN 'CANCELADA' THEN 'nao_executado'
  WHEN 'AGENDADA' THEN 'disponivel'
  ELSE 'em_andamento'
END;

ALTER TABLE jogos DROP COLUMN status;
ALTER TABLE jogos RENAME COLUMN status_antigo TO status;
ALTER TABLE jogos ALTER COLUMN status SET DEFAULT 'encerrado';

ALTER TABLE jogos
  DROP COLUMN IF EXISTS started_at,
  DROP COLUMN IF EXISTS ended_at,
  DROP COLUMN IF EXISTS finalized_at;

DROP INDEX IF EXISTS jogos_equipe_id_status_idx;

DROP TYPE IF EXISTS jogo_status;

COMMIT;
