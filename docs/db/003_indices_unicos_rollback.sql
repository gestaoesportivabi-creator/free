BEGIN;

DROP INDEX IF EXISTS pse_treinos_jogador_id_data_key;
DROP INDEX IF EXISTS pse_jogos_jogo_id_jogador_id_key;
DROP INDEX IF EXISTS psr_treinos_jogador_id_data_key;
DROP INDEX IF EXISTS psr_jogos_jogo_id_jogador_id_key;
DROP INDEX IF EXISTS qualidade_sono_jogador_id_data_key;
DROP INDEX IF EXISTS pse_treinos_jogador_id_data_idx;
DROP INDEX IF EXISTS psr_treinos_jogador_id_data_idx;
DROP INDEX IF EXISTS qualidade_sono_jogador_id_data_idx;
DROP INDEX IF EXISTS bem_estar_diario_jogador_id_data_idx;
DROP INDEX IF EXISTS jogos_eventos_jogo_id_minuto_segundo_idx;

COMMIT;
