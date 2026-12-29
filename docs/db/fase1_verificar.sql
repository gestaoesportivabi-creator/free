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

-- 6. View ainda enxerga falta gravada só no JSON.
SELECT COUNT(*) AS faltas_json
FROM jogos j
CROSS JOIN LATERAL jsonb_array_elements(
  CASE
    WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
    ELSE '[]'::jsonb
  END
) AS elem
WHERE elem->>'action' IN ('falta', 'foul');

SELECT COALESCE(SUM(faltas_pro + faltas_contra), 0) AS faltas_view
FROM jogos_faltas_periodo;
