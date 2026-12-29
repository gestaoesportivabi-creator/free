-- 002_ux_lote.sql
-- Próximo lote de UX. Revisável. NÃO aplicar daqui.
-- Preview e produção são o mesmo banco.
-- Ids em TEXT, como o restante do schema (`jogos.id`, `jogadores.id`).

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Períodos de cada atleta em quadra (entrada/saída em segundos de jogo).
CREATE TABLE IF NOT EXISTS jogos_periodos_quadra (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  jogo_id TEXT NOT NULL REFERENCES jogos(id) ON DELETE CASCADE,
  jogador_id TEXT NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
  entrada_seg INTEGER NOT NULL CHECK (entrada_seg >= 0),
  saida_seg INTEGER CHECK (saida_seg IS NULL OR saida_seg >= entrada_seg),
  CONSTRAINT jogos_periodos_quadra_aberto_unico
    EXCLUDE USING gist (jogo_id WITH =, jogador_id WITH =) WHERE (saida_seg IS NULL)
);

CREATE INDEX IF NOT EXISTS jogos_periodos_quadra_jogo_jogador_idx
  ON jogos_periodos_quadra (jogo_id, jogador_id);
CREATE INDEX IF NOT EXISTS jogos_periodos_quadra_jogo_entrada_idx
  ON jogos_periodos_quadra (jogo_id, entrada_seg);

-- Backfill a partir de jogos_eventos (ENTRADA/SAIDA em minuto+segundo).
-- Cada ENTRADA abre um período. A SAIDA seguinte fecha. Se vier outra ENTRADA
-- sem SAIDA, o período anterior fecha no instante da nova entrada.
WITH ordered AS (
  SELECT
    e.jogo_id,
    e.jogador_id,
    e.tipo_evento,
    (e.minuto * 60 + e.segundo) AS t,
    LEAD(e.tipo_evento) OVER w AS next_tipo,
    LEAD(e.minuto * 60 + e.segundo) OVER w AS next_t
  FROM jogos_eventos e
  WHERE e.tipo_evento IN ('ENTRADA', 'SAIDA')
  WINDOW w AS (
    PARTITION BY e.jogo_id, e.jogador_id
    ORDER BY e.minuto, e.segundo, e.created_at, e.id
  )
)
INSERT INTO jogos_periodos_quadra (jogo_id, jogador_id, entrada_seg, saida_seg)
SELECT
  o.jogo_id,
  o.jogador_id,
  o.t,
  CASE
    WHEN o.next_tipo IN ('SAIDA', 'ENTRADA') THEN o.next_t
    ELSE NULL
  END
FROM ordered o
WHERE o.tipo_evento = 'ENTRADA'
  AND NOT EXISTS (
    SELECT 1 FROM jogos_periodos_quadra p
    WHERE p.jogo_id = o.jogo_id
      AND p.jogador_id = o.jogador_id
      AND p.entrada_seg = o.t
  );

-- 2. Lances com id criado no aparelho, único por partida.
CREATE TABLE IF NOT EXISTS jogos_lances (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  jogo_id TEXT NOT NULL REFERENCES jogos(id) ON DELETE CASCADE,
  client_event_id VARCHAR(80) NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT jogos_lances_jogo_client_event_key UNIQUE (jogo_id, client_event_id)
);

CREATE INDEX IF NOT EXISTS jogos_lances_jogo_id_idx ON jogos_lances (jogo_id);

-- Backfill: o `id` atual do JSON vira client_event_id. Lance sem id ganha um uuid.
INSERT INTO jogos_lances (jogo_id, client_event_id, payload)
SELECT
  j.id,
  COALESCE(NULLIF(btrim(elem->>'id'), ''), gen_random_uuid()::text),
  elem
FROM jogos j
CROSS JOIN LATERAL jsonb_array_elements(
  CASE
    WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
    ELSE '[]'::jsonb
  END
) AS elem
ON CONFLICT (jogo_id, client_event_id) DO NOTHING;

-- 3. Histórico de edições dos lances.
CREATE TABLE IF NOT EXISTS jogos_lances_edicoes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  lance_id TEXT NOT NULL REFERENCES jogos_lances(id) ON DELETE CASCADE,
  jogo_id TEXT NOT NULL REFERENCES jogos(id) ON DELETE CASCADE,
  edited_by TEXT,
  before JSONB NOT NULL,
  after JSONB NOT NULL,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS jogos_lances_edicoes_lance_created_idx
  ON jogos_lances_edicoes (lance_id, created_at DESC);
CREATE INDEX IF NOT EXISTS jogos_lances_edicoes_jogo_id_idx
  ON jogos_lances_edicoes (jogo_id);

-- 4. Faltas por período: derivadas da fita, sem tabela própria.
-- A fita grava action = 'falta'. 'foul' entra só por segurança.
-- Se a partida já tiver linhas em jogos_lances, a view lê dali; senão, do JSON.
CREATE OR REPLACE VIEW jogos_faltas_periodo AS
WITH fonte AS (
  SELECT l.jogo_id, l.payload AS elem
  FROM jogos_lances l
  UNION ALL
  SELECT j.id, elem
  FROM jogos j
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE
      WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
      ELSE '[]'::jsonb
    END
  ) AS elem
  WHERE NOT EXISTS (
    SELECT 1 FROM jogos_lances l WHERE l.jogo_id = j.id
  )
)
SELECT
  f.jogo_id,
  COALESCE(NULLIF(btrim(f.elem->>'period'), ''), '1T') AS periodo,
  COUNT(*) FILTER (
    WHERE f.elem->>'action' IN ('falta', 'foul')
      AND COALESCE(f.elem->>'foulTeam', 'for') = 'for'
  )::int AS faltas_pro,
  COUNT(*) FILTER (
    WHERE f.elem->>'action' IN ('falta', 'foul')
      AND f.elem->>'foulTeam' = 'against'
  )::int AS faltas_contra
FROM fonte f
WHERE f.elem->>'action' IN ('falta', 'foul')
GROUP BY f.jogo_id, COALESCE(NULLIF(btrim(f.elem->>'period'), ''), '1T');

-- 5. Token de resposta do wellness, um por atleta e por dia. Guarda só o hash.
CREATE TABLE IF NOT EXISTS wellness_resposta_tokens (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  jogador_id TEXT NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ(6) NOT NULL,
  used_at TIMESTAMPTZ(6),
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT wellness_resposta_tokens_jogador_data_key UNIQUE (jogador_id, data),
  CONSTRAINT wellness_resposta_tokens_token_hash_key UNIQUE (token_hash)
);

COMMIT;
