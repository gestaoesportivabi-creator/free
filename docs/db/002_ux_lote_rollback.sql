-- 002_ux_lote_rollback.sql
-- Remove o lote de UX. jogos_eventos e post_match_event_log permanecem.

BEGIN;

DROP VIEW IF EXISTS jogos_faltas_periodo;
DROP TABLE IF EXISTS jogos_lances_edicoes;
DROP TABLE IF EXISTS jogos_lances;
DROP TABLE IF EXISTS jogos_periodos_quadra;
DROP TABLE IF EXISTS wellness_resposta_tokens;

COMMIT;
