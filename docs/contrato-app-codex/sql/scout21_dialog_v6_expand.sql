-- NÃO APLICAR por agente. Preview e produção compartilham o mesmo Postgres.
-- Bruno revisa e roda pessoalmente, se aprovar.
-- Isto NÃO é o schema.sql da homologação (trava conta_hml / scoutlab).
-- Expand aditivo. Sem backfill. Sem enum. jogos.status permanece varchar.

CREATE TABLE IF NOT EXISTS scout21_dialog_v6 (
  seq serial PRIMARY KEY,
  owner_id text NOT NULL,
  team_id text NOT NULL REFERENCES equipes(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('app', 'wa')),
  external_id text NOT NULL,
  question text NOT NULL,
  answer text,
  state text NOT NULL CHECK (state IN ('pending', 'done', 'unavailable', 'cancelled')),
  game_id text,
  created timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, source, external_id)
);

CREATE INDEX IF NOT EXISTS scout21_dialog_list_v6
  ON scout21_dialog_v6 (owner_id, team_id, seq);
