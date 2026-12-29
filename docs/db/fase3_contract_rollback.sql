-- fase3_contract_rollback.sql
-- Recoloca o varchar antigo ao lado do enum. Só com backup.
-- O código da fase 2 ainda consegue gravar o varchar. O app anterior à fase 2
-- volta a gravar os quatro valores antigos.

BEGIN;

ALTER TABLE jogos
  ALTER COLUMN status DROP DEFAULT,
  ALTER COLUMN status DROP NOT NULL;

ALTER TABLE jogos RENAME COLUMN status TO status_v2;

ALTER TABLE jogos
  ADD COLUMN IF NOT EXISTS status VARCHAR(50);

UPDATE jogos
SET status = CASE status_v2::text
  WHEN 'FINALIZADA' THEN 'encerrado'
  WHEN 'CANCELADA' THEN 'nao_executado'
  WHEN 'AGENDADA' THEN 'disponivel'
  ELSE 'em_andamento'
END;

ALTER TABLE jogos ALTER COLUMN status SET DEFAULT 'encerrado';

CREATE OR REPLACE FUNCTION jogos_status_v2_from_legacy()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.status_v2 := CASE lower(COALESCE(NEW.status, ''))
    WHEN 'disponivel' THEN 'AGENDADA'::jogo_status
    WHEN 'agendada' THEN 'AGENDADA'::jogo_status
    WHEN 'em_andamento' THEN 'EM_ANDAMENTO'::jogo_status
    WHEN 'intervalo' THEN 'INTERVALO'::jogo_status
    WHEN 'encerrada' THEN 'ENCERRADA'::jogo_status
    WHEN 'encerrado' THEN 'FINALIZADA'::jogo_status
    WHEN 'finalizada' THEN 'FINALIZADA'::jogo_status
    WHEN 'nao_executado' THEN 'CANCELADA'::jogo_status
    WHEN 'cancelada' THEN 'CANCELADA'::jogo_status
    ELSE NEW.status_v2
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS jogos_status_v2_from_legacy ON jogos;
CREATE TRIGGER jogos_status_v2_from_legacy
  BEFORE INSERT OR UPDATE OF status ON jogos
  FOR EACH ROW
  EXECUTE PROCEDURE jogos_status_v2_from_legacy();

CREATE INDEX IF NOT EXISTS jogos_equipe_id_status_v2_idx
  ON jogos (equipe_id, status_v2);

COMMIT;
