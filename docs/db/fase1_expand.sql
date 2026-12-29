-- fase1_expand.sql
-- Fase 1, aditiva. NÃO aplicar daqui. Preview e produção são o mesmo banco.
-- Não renomeia coluna. Não troca o tipo de jogos.status (continua varchar).
-- O app no ar segue gravando disponivel / em_andamento / encerrado / nao_executado.
--
-- Lock: ADD COLUMN nula e CREATE TABLE pedem ACCESS EXCLUSIVE curto em jogos/jogadores
-- (catálogo). Em Postgres 11+ ADD COLUMN sem default volátil não reescreve a tabela.
-- Tempo estimado: segundos, mesmo com dezenas de milhares de jogos.
-- Ligação: DIRECT_URL em session mode.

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
  ADD COLUMN IF NOT EXISTS status_v2 jogo_status,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMPTZ(6);

CREATE INDEX IF NOT EXISTS jogos_equipe_id_status_v2_idx
  ON jogos (equipe_id, status_v2);

-- Enquanto o app antigo só grava jogos.status, o trigger espelha o varchar em status_v2.
-- Não mexe em jogos.status.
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

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS jogos_periodos_quadra (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  jogo_id TEXT NOT NULL REFERENCES jogos(id) ON DELETE CASCADE,
  jogador_id TEXT NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
  entrada_seg INTEGER NOT NULL CHECK (entrada_seg >= 0),
  saida_seg INTEGER CHECK (saida_seg IS NULL OR saida_seg >= entrada_seg)
);

CREATE INDEX IF NOT EXISTS jogos_periodos_quadra_jogo_jogador_idx
  ON jogos_periodos_quadra (jogo_id, jogador_id);
CREATE INDEX IF NOT EXISTS jogos_periodos_quadra_jogo_entrada_idx
  ON jogos_periodos_quadra (jogo_id, entrada_seg);

-- Impede dois períodos abertos e também períodos fechados que se sobrepõem.
-- int4range gist é nativo; btree_gist cobre a igualdade de jogo_id/jogador_id.
ALTER TABLE jogos_periodos_quadra
  DROP CONSTRAINT IF EXISTS jogos_periodos_quadra_aberto_unico;
ALTER TABLE jogos_periodos_quadra
  DROP CONSTRAINT IF EXISTS jogos_periodos_quadra_sem_sobrepor;
ALTER TABLE jogos_periodos_quadra
  ADD CONSTRAINT jogos_periodos_quadra_sem_sobrepor
  EXCLUDE USING gist (
    jogo_id WITH =,
    jogador_id WITH =,
    int4range(entrada_seg, COALESCE(saida_seg, 2147483647), '[)') WITH &&
  );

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

-- Faltas: lê a fita JSON que o app grava hoje E lances da tabela nova.
-- Dedup: mesmo client_event_id, ou o mesmo payload quando o JSON não tem id
-- (o backfill inventa uuid; sem isso a falta sem id conta duas vezes).
CREATE OR REPLACE VIEW jogos_faltas_periodo AS
WITH fita AS (
  SELECT
    j.id AS jogo_id,
    elem,
    NULLIF(btrim(elem->>'id'), '') AS cid
  FROM jogos j
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE
      WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
      ELSE '[]'::jsonb
    END
  ) AS elem
),
lances_ainda_fora_da_fita AS (
  SELECT
    l.jogo_id,
    l.payload AS elem,
    l.client_event_id AS cid
  FROM jogos_lances l
  WHERE NOT EXISTS (
    SELECT 1
    FROM fita f
    WHERE f.jogo_id = l.jogo_id
      AND (
        (f.cid IS NOT NULL AND f.cid = l.client_event_id)
        OR f.elem = l.payload
        OR NULLIF(btrim(l.payload->>'id'), '') = f.cid
      )
  )
),
fonte AS (
  SELECT jogo_id, elem FROM fita
  UNION ALL
  SELECT jogo_id, elem FROM lances_ainda_fora_da_fita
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
