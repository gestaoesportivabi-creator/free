-- 003_indices_unicos.sql
-- Unicidade de wellness e índices de consulta quente.
-- Antes de aplicar, o SELECT de duplicatas precisa voltar vazio.

-- Duplicatas que bloqueiam o unique (não faz parte da transação de escrita):
-- SELECT jogador_id, data, COUNT(*) FROM pse_treinos GROUP BY 1, 2 HAVING COUNT(*) > 1;
-- SELECT jogo_id, jogador_id, COUNT(*) FROM pse_jogos GROUP BY 1, 2 HAVING COUNT(*) > 1;
-- SELECT jogador_id, data, COUNT(*) FROM psr_treinos GROUP BY 1, 2 HAVING COUNT(*) > 1;
-- SELECT jogo_id, jogador_id, COUNT(*) FROM psr_jogos GROUP BY 1, 2 HAVING COUNT(*) > 1;
-- SELECT jogador_id, data, COUNT(*) FROM qualidade_sono GROUP BY 1, 2 HAVING COUNT(*) > 1;

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS pse_treinos_jogador_id_data_key
  ON pse_treinos (jogador_id, data);
CREATE UNIQUE INDEX IF NOT EXISTS pse_jogos_jogo_id_jogador_id_key
  ON pse_jogos (jogo_id, jogador_id);
CREATE UNIQUE INDEX IF NOT EXISTS psr_treinos_jogador_id_data_key
  ON psr_treinos (jogador_id, data);
CREATE UNIQUE INDEX IF NOT EXISTS psr_jogos_jogo_id_jogador_id_key
  ON psr_jogos (jogo_id, jogador_id);
CREATE UNIQUE INDEX IF NOT EXISTS qualidade_sono_jogador_id_data_key
  ON qualidade_sono (jogador_id, data);

CREATE INDEX IF NOT EXISTS pse_treinos_jogador_id_data_idx
  ON pse_treinos (jogador_id, data DESC);
CREATE INDEX IF NOT EXISTS psr_treinos_jogador_id_data_idx
  ON psr_treinos (jogador_id, data DESC);
CREATE INDEX IF NOT EXISTS qualidade_sono_jogador_id_data_idx
  ON qualidade_sono (jogador_id, data DESC);
CREATE INDEX IF NOT EXISTS bem_estar_diario_jogador_id_data_idx
  ON bem_estar_diario (jogador_id, data DESC);
CREATE INDEX IF NOT EXISTS jogos_eventos_jogo_id_minuto_segundo_idx
  ON jogos_eventos (jogo_id, minuto, segundo);

-- jogos já tem (equipe_id, data DESC). Lances da fita continuam no JSON até 002.

COMMIT;
