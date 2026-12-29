-- 001_jogo_status.sql
-- Revisável. NÃO aplicar daqui. O Bruno roda em produção depois do backup.
-- Preview e produção usam o mesmo banco: não rodar no preview.
-- Ligação: DIRECT_URL em session mode, não o pooler de transação.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'jogo_status') THEN
    CREATE TYPE jogo_status AS ENUM (
      'AGENDADA',
      'EM_ANDAMENTO',
      'INTERVALO',
      'ENCERRADA',
      'FINALIZADA',
      'CANCELADA'
    );
  END IF;
END $$;

ALTER TABLE jogos
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMPTZ(6);

-- A troca de tipo da coluna status fica no backfill, depois de copiar os valores.
-- Aqui só o enum e os marcos de tempo.

CREATE INDEX IF NOT EXISTS jogos_equipe_id_status_idx
  ON jogos (equipe_id, status);

COMMIT;
