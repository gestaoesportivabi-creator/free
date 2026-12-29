-- fase1_verificar.sql
-- Só leitura. Rodar depois de fase1_expand.sql e fase1_expand_backfill.sql.

-- 1. jogos.status continua varchar com os quatro valores do app no ar.
SELECT status, COUNT(*) FROM jogos GROUP BY 1 ORDER BY 1;

-- 2. Toda partida tem status_v2.
SELECT COUNT(*) AS sem_status_v2 FROM jogos WHERE status_v2 IS NULL;

-- 3. Colunas novas existem e o tipo antigo não mudou.
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'jogos'
  AND column_name IN ('status', 'status_v2', 'started_at', 'ended_at', 'finalized_at')
ORDER BY column_name;

-- 4. Contagem de lances = elementos do JSON.
SELECT j.id
FROM jogos j
LEFT JOIN LATERAL (
  SELECT COUNT(*)::int AS n
  FROM jsonb_array_elements(
    CASE
      WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
      ELSE '[]'::jsonb
    END
  ) AS elem
) fita ON true
LEFT JOIN LATERAL (
  SELECT COUNT(*)::int AS n FROM jogos_lances l WHERE l.jogo_id = j.id
) tab ON true
WHERE COALESCE(fita.n, 0) <> COALESCE(tab.n, 0);

-- 5. Titular sem ENTRADA ganhou período.
SELECT j.id, btrim(player_id) AS jogador_id
FROM jogos j
CROSS JOIN LATERAL jsonb_array_elements_text(
  CASE
    WHEN jsonb_typeof(j.lineup -> 'players') = 'array' THEN j.lineup -> 'players'
    ELSE '[]'::jsonb
  END
) AS player_id
WHERE btrim(player_id) <> ''
  AND NOT EXISTS (
    SELECT 1 FROM jogos_eventos e
    WHERE e.jogo_id = j.id AND e.jogador_id = btrim(player_id) AND e.tipo_evento = 'ENTRADA'
  )
  AND NOT EXISTS (
    SELECT 1 FROM jogos_periodos_quadra q
    WHERE q.jogo_id = j.id AND q.jogador_id = btrim(player_id)
  );

-- 6. Falta a falta: cada falta da fita JSON, uma linha.
-- Enquanto o app só grava o JSON, a view não pode passar da fita.
WITH fita_faltas AS (
  SELECT
    j.id AS jogo_id,
    COALESCE(NULLIF(btrim(elem->>'period'), ''), '1T') AS periodo,
    CASE
      WHEN elem->>'foulTeam' = 'against' THEN 'contra'
      ELSE 'pro'
    END AS lado,
    NULLIF(btrim(elem->>'id'), '') AS lance_id,
    elem AS payload,
    ROW_NUMBER() OVER (
      PARTITION BY j.id
      ORDER BY elem->>'timestamp', elem->>'id', elem::text
    ) AS n
  FROM jogos j
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE
      WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
      ELSE '[]'::jsonb
    END
  ) AS elem
  WHERE elem->>'action' IN ('falta', 'foul')
),
fita AS (
  SELECT
    jogo_id,
    periodo,
    COUNT(*) FILTER (WHERE lado = 'pro')::int AS faltas_pro,
    COUNT(*) FILTER (WHERE lado = 'contra')::int AS faltas_contra
  FROM fita_faltas
  GROUP BY jogo_id, periodo
)
SELECT
  ff.jogo_id,
  ff.n,
  ff.periodo,
  ff.lado,
  ff.lance_id,
  ff.payload,
  COALESCE(f.faltas_pro, 0) AS fita_pro,
  COALESCE(v.faltas_pro, 0) AS view_pro,
  COALESCE(f.faltas_contra, 0) AS fita_contra,
  COALESCE(v.faltas_contra, 0) AS view_contra
FROM fita_faltas ff
LEFT JOIN fita f
  ON f.jogo_id = ff.jogo_id AND f.periodo = ff.periodo
LEFT JOIN jogos_faltas_periodo v
  ON v.jogo_id = ff.jogo_id AND v.periodo = ff.periodo
WHERE COALESCE(v.faltas_pro, 0) <> COALESCE(f.faltas_pro, 0)
   OR COALESCE(v.faltas_contra, 0) <> COALESCE(f.faltas_contra, 0)
ORDER BY ff.jogo_id, ff.n;

-- Partida/período em que a view tem falta e a fita não tem nenhuma linha.
SELECT
  v.jogo_id,
  v.periodo,
  v.faltas_pro AS view_pro,
  v.faltas_contra AS view_contra
FROM jogos_faltas_periodo v
WHERE NOT EXISTS (
  SELECT 1
  FROM jogos j
  CROSS JOIN LATERAL jsonb_array_elements(
    CASE
      WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
      ELSE '[]'::jsonb
    END
  ) AS elem
  WHERE j.id = v.jogo_id
    AND elem->>'action' IN ('falta', 'foul')
    AND COALESCE(NULLIF(btrim(elem->>'period'), ''), '1T') = v.periodo
)
  AND (v.faltas_pro > 0 OR v.faltas_contra > 0);

DO $$
DECLARE
  passou integer;
BEGIN
  WITH fita AS (
    SELECT
      j.id AS jogo_id,
      COALESCE(NULLIF(btrim(elem->>'period'), ''), '1T') AS periodo,
      COUNT(*) FILTER (
        WHERE elem->>'action' IN ('falta', 'foul')
          AND COALESCE(elem->>'foulTeam', 'for') = 'for'
      )::int AS faltas_pro,
      COUNT(*) FILTER (
        WHERE elem->>'action' IN ('falta', 'foul')
          AND elem->>'foulTeam' = 'against'
      )::int AS faltas_contra
    FROM jogos j
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
        ELSE '[]'::jsonb
      END
    ) AS elem
    WHERE elem->>'action' IN ('falta', 'foul')
    GROUP BY j.id, COALESCE(NULLIF(btrim(elem->>'period'), ''), '1T')
  )
  SELECT COUNT(*) INTO passou
  FROM fita f
  FULL OUTER JOIN jogos_faltas_periodo v
    ON v.jogo_id = f.jogo_id AND v.periodo = f.periodo
  WHERE COALESCE(v.faltas_pro, 0) > COALESCE(f.faltas_pro, 0)
     OR COALESCE(v.faltas_contra, 0) > COALESCE(f.faltas_contra, 0);

  IF passou > 0 THEN
    RAISE EXCEPTION
      'fase1 verificar: a view jogos_faltas_periodo passou da fita em % linha(s). Enquanto o app só grava o JSON, isso é falta duplicada.',
      passou;
  END IF;
END $$;
