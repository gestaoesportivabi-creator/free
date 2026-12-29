-- fase1_expand_backfill.sql
-- Idempotente. Rodar DEPOIS de fase1_expand.sql. NÃO aplicar daqui.
-- Não altera jogos.status. Só preenche status_v2 nulo e as tabelas novas.
--
-- Lock: UPDATE de jogos pega ROW EXCLUSIVE; leituras seguem. INSERT nas tabelas
-- novas não bloqueia a coleta. Tempo estimado: proporcional ao número de jogos
-- e de lances no JSON. Sem COUNT de produção nesta auditoria; para o volume
-- típico de um clube, segundos a poucos minutos.
--
-- Relógio de jogos_eventos: ScoutTable grava MM:SS a partir de elapsedTime em
-- segundos absolutos. TimeSelectionModal aceita minuto 0–40. O 2º tempo do
-- clockService começa em 20:00 absolutos (1200 s). minuto*60+segundo é esse
-- eixo. A fita de lances (post_match_event_log.time) é relativa à metade;
-- jogos_eventos não usa period, então o backfill NÃO soma 20 min de novo.

BEGIN;

-- status_v2: só linhas ainda nulas, para poder repetir.
UPDATE jogos j
SET status_v2 = CASE
  WHEN lower(COALESCE(j.status, '')) IN ('nao_executado', 'cancelada') THEN 'CANCELADA'::jogo_status
  WHEN lower(COALESCE(j.status, '')) IN ('encerrado', 'finalizada') THEN 'FINALIZADA'::jogo_status
  WHEN (j.lineup -> 'clockSnapshot' ->> 'state') = 'INTERVALO'
       AND lower(COALESCE(j.status, '')) IN ('em_andamento', 'intervalo', '') THEN 'INTERVALO'::jogo_status
  WHEN (j.lineup -> 'clockSnapshot' ->> 'state') = 'ENCERRADO'
       AND jsonb_typeof(j.post_match_event_log) = 'array'
       AND jsonb_array_length(j.post_match_event_log) > 0
       AND lower(COALESCE(j.status, '')) IN ('em_andamento', 'encerrada') THEN 'ENCERRADA'::jogo_status
  WHEN lower(COALESCE(j.status, '')) IN ('em_andamento')
       AND (
         (jsonb_typeof(j.post_match_event_log) = 'array' AND jsonb_array_length(j.post_match_event_log) > 0)
         OR (j.lineup -> 'clockSnapshot' ->> 'state') IN ('PRIMEIRO_TEMPO', 'SEGUNDO_TEMPO', 'SINCRONIZANDO', 'PAUSADO', 'INTERVALO', 'ENCERRADO')
       ) THEN 'EM_ANDAMENTO'::jogo_status
  WHEN lower(COALESCE(j.status, '')) IN ('disponivel', 'agendada', '') THEN 'AGENDADA'::jogo_status
  WHEN j.status IS NULL
       AND (j.post_match_event_log IS NULL OR j.post_match_event_log = '[]'::jsonb)
       AND COALESCE(j.gols_pro, 0) = 0
       AND COALESCE(j.gols_contra, 0) = 0 THEN 'AGENDADA'::jogo_status
  WHEN jsonb_typeof(j.post_match_event_log) = 'array'
       AND jsonb_array_length(j.post_match_event_log) > 0 THEN 'FINALIZADA'::jogo_status
  ELSE 'AGENDADA'::jogo_status
END
WHERE j.status_v2 IS NULL;

UPDATE jogos
SET status_v2 = 'AGENDADA'
WHERE status_v2 = 'EM_ANDAMENTO'
  AND (post_match_event_log IS NULL OR post_match_event_log = '[]'::jsonb
       OR jsonb_typeof(post_match_event_log) <> 'array'
       OR jsonb_array_length(post_match_event_log) = 0)
  AND COALESCE(lineup -> 'clockSnapshot' ->> 'state', 'PRE_JOGO') IN ('PRE_JOGO', '');

UPDATE jogos
SET
  started_at = CASE
    WHEN status_v2 IN ('EM_ANDAMENTO', 'INTERVALO', 'ENCERRADA', 'FINALIZADA')
      THEN COALESCE(started_at, created_at AT TIME ZONE 'UTC')
    ELSE started_at
  END,
  ended_at = CASE
    WHEN status_v2 IN ('ENCERRADA', 'FINALIZADA')
      THEN COALESCE(ended_at, created_at AT TIME ZONE 'UTC')
    ELSE ended_at
  END,
  finalized_at = CASE
    WHEN status_v2 = 'FINALIZADA'
      THEN COALESCE(finalized_at, created_at AT TIME ZONE 'UTC')
    ELSE finalized_at
  END
WHERE started_at IS NULL OR ended_at IS NULL OR finalized_at IS NULL;

-- Períodos a partir de ENTRADA/SAIDA. Relógio absoluto, como gravado.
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

-- Titular em lineup.players sem nenhum ENTRADA: começa em 0.
-- Fecha na primeira SAIDA, se houver.
INSERT INTO jogos_periodos_quadra (jogo_id, jogador_id, entrada_seg, saida_seg)
SELECT
  j.id,
  btrim(player_id),
  0,
  (
    SELECT (s.minuto * 60 + s.segundo)
    FROM jogos_eventos s
    WHERE s.jogo_id = j.id
      AND s.jogador_id = btrim(player_id)
      AND s.tipo_evento = 'SAIDA'
    ORDER BY s.minuto, s.segundo, s.created_at
    LIMIT 1
  )
FROM jogos j
CROSS JOIN LATERAL jsonb_array_elements_text(
  CASE
    WHEN jsonb_typeof(j.lineup -> 'players') = 'array' THEN j.lineup -> 'players'
    ELSE '[]'::jsonb
  END
) AS player_id
WHERE btrim(player_id) <> ''
  AND EXISTS (SELECT 1 FROM jogadores p WHERE p.id = btrim(player_id))
  AND NOT EXISTS (
    SELECT 1 FROM jogos_eventos e
    WHERE e.jogo_id = j.id
      AND e.jogador_id = btrim(player_id)
      AND e.tipo_evento = 'ENTRADA'
  )
  AND NOT EXISTS (
    SELECT 1 FROM jogos_periodos_quadra q
    WHERE q.jogo_id = j.id
      AND q.jogador_id = btrim(player_id)
  );

-- Id repetido na mesma partida: falha. Não usa ON CONFLICT DO NOTHING.
DO $$
DECLARE
  repetidos integer;
BEGIN
  SELECT COUNT(*) INTO repetidos
  FROM (
    SELECT j.id, NULLIF(btrim(elem->>'id'), '') AS cid
    FROM jogos j
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(j.post_match_event_log) = 'array' THEN j.post_match_event_log
        ELSE '[]'::jsonb
      END
    ) AS elem
    WHERE NULLIF(btrim(elem->>'id'), '') IS NOT NULL
    GROUP BY j.id, NULLIF(btrim(elem->>'id'), '')
    HAVING COUNT(*) > 1
  ) d;

  IF repetidos > 0 THEN
    RAISE EXCEPTION
      'fase1 backfill jogos_lances: % id(s) repetido(s) na mesma partida. Corrija a fita antes de repetir. Nada foi descartado.',
      repetidos;
  END IF;
END $$;

-- Idempotente por partida: se a tabela já tem linhas daquele jogo, não reinsere.
-- Lance sem id ganha uuid. Id repetido já abortou acima.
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
WHERE NOT EXISTS (
  SELECT 1 FROM jogos_lances l WHERE l.jogo_id = j.id
);

-- Contagem tem de bater com o JSON. Lance sem id ganhou uuid na primeira vez;
-- na repetição o WHERE NOT EXISTS evita duplicar pelo client_event_id já gravado
-- só quando o JSON tinha id. Sem id, a repetição poderia inserir de novo:
-- por isso a verificação abaixo aborta se a tabela tiver menos linhas que o JSON.
DO $$
DECLARE
  mismatch integer;
BEGIN
  SELECT COUNT(*) INTO mismatch
  FROM (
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
    WHERE COALESCE(fita.n, 0) <> COALESCE(tab.n, 0)
  ) d;

  IF mismatch > 0 THEN
    RAISE EXCEPTION
      'fase1 backfill jogos_lances: % partida(s) com contagem diferente da fita.',
      mismatch;
  END IF;
END $$;

COMMIT;
