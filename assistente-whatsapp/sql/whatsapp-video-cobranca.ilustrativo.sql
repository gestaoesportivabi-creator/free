-- ILUSTRATIVO. Não aplicar por agente. Não entra em backend/migrations/.
-- Bruno roda depois, à mão, se aprovar. Este PR não executa SQL e não escreve no banco.
-- Não altera scout_subscriptions. Não lê TRIAL_DURATION_DAYS.
-- Não recria possession_seconds_* (removidas na 015). Não mexe em clockSnapshot.

-- Direito pago do Scout 21 Vídeo. Add-on, separado do teste de 30 dias da conta.
-- Quem marca como pago é o humano (Bruno), depois da conversa no 99148.
-- O bot não cobra, não grava provider* e não abre checkout.

CREATE TABLE IF NOT EXISTS whatsapp_video_direitos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  plano text NOT NULL,
  marcado_pago_em timestamptz NOT NULL,
  marcado_pago_por text NOT NULL,
  jogos_incluidos integer NOT NULL,
  jogos_usados integer NOT NULL DEFAULT 0,
  jogos_avulsos_restantes integer NOT NULL DEFAULT 0,
  periodo_inicio timestamptz,
  periodo_fim timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT whatsapp_video_direitos_plano_check CHECK (plano IN ('jogo', 'mes')),
  CONSTRAINT whatsapp_video_direitos_jogos_check CHECK (
    jogos_incluidos IN (1, 4)
    AND jogos_usados >= 0
    AND jogos_avulsos_restantes >= 0
  )
);

CREATE INDEX IF NOT EXISTS whatsapp_video_direitos_phone_idx
  ON whatsapp_video_direitos (phone_e164, marcado_pago_em DESC);

CREATE INDEX IF NOT EXISTS whatsapp_video_direitos_user_idx
  ON whatsapp_video_direitos (user_id);

ALTER TABLE whatsapp_video_direitos ENABLE ROW LEVEL SECURITY;

-- Sem policy para anon. Service role da API continua no bypass do Supabase.
-- experiencia_ate continua em whatsapp_vinculos, quando essa tabela existir.
-- Nada aqui prorroga os 7 dias do WhatsApp nem os 30 dias da conta.
