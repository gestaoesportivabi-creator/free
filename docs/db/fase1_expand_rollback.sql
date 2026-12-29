-- fase1_expand_rollback.sql
-- Desfaz só a fase 1. jogos.status varchar permanece como estava.
-- Não aplicar daqui.

BEGIN;

DROP VIEW IF EXISTS jogos_faltas_periodo;
DROP TABLE IF EXISTS jogos_lances_edicoes;
DROP TABLE IF EXISTS jogos_lances;
DROP TABLE IF EXISTS jogos_periodos_quadra;
DROP TABLE IF EXISTS wellness_resposta_tokens;

DROP TRIGGER IF EXISTS jogos_status_v2_from_legacy ON jogos;
DROP FUNCTION IF EXISTS jogos_status_v2_from_legacy();

DROP INDEX IF EXISTS jogos_equipe_id_status_v2_idx;

ALTER TABLE jogos
  DROP COLUMN IF EXISTS status_v2,
  DROP COLUMN IF EXISTS started_at,
  DROP COLUMN IF EXISTS ended_at,
  DROP COLUMN IF EXISTS finalized_at;

DROP TYPE IF EXISTS jogo_status;

COMMIT;
