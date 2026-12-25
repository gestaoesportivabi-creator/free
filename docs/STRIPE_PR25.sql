-- Stripe / billing (PR #25, atualizado sobre a main)
-- NÃO EXECUTAR a partir deste repositório, CI, Cloud Agent ou preview.
-- Este arquivo é o roteiro para o Bruno rodar à mão, depois de backup,
-- e só com aprovação explícita. Nada aqui foi aplicado em nenhum banco.
--
-- Schema atual (backend/prisma/schema.prisma, model Subscription):
--   tabela scout_subscriptions
--   colunas já existentes: provider, provider_customer_id,
--   provider_subscription_id, current_period_end, canceled_at
--   enum scout_subscription_status já tem active, past_due, canceled
--
-- Obrigatório para o código deste PR: NENHUM DDL/DML.
-- Admin PRO não usa SQL: usa a env ADMIN_PRO_EMAILS.

-- ---------------------------------------------------------------------------
-- 0) Conferência (somente leitura). Rodar ANTES de qualquer índice.
-- ---------------------------------------------------------------------------
-- SELECT column_name, data_type
--   FROM information_schema.columns
--  WHERE table_name = 'scout_subscriptions'
--    AND column_name IN (
--      'provider',
--      'provider_customer_id',
--      'provider_subscription_id',
--      'current_period_end',
--      'canceled_at'
--    );
--
-- SELECT unnest(enum_range(NULL::scout_subscription_status));

-- ---------------------------------------------------------------------------
-- 1) Opcional (performance). A tabela é pequena; o webhook funciona sem isto.
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS scout_subscriptions_provider_subscription_id_idx
  ON scout_subscriptions (provider_subscription_id);

CREATE INDEX IF NOT EXISTS scout_subscriptions_provider_customer_id_idx
  ON scout_subscriptions (provider_customer_id);

-- Depois, se os índices existirem, espelhar no Prisma (não aplicado neste PR):
--   @@index([providerSubscriptionId])
--   @@index([providerCustomerId])

-- ---------------------------------------------------------------------------
-- 2) Rollback dos índices opcionais (também NÃO executar daqui).
-- ---------------------------------------------------------------------------
-- DROP INDEX IF EXISTS scout_subscriptions_provider_subscription_id_idx;
-- DROP INDEX IF EXISTS scout_subscriptions_provider_customer_id_idx;

-- ---------------------------------------------------------------------------
-- 3) Se o webhook já tiver gravado provider='stripe' e for preciso desfazer
--    o efeito comercial, NÃO há SQL automático seguro. Cada linha precisa
--    de revisão manual (user_id, status anterior, trial_ends_at). Não rode
--    UPDATE em massa.
-- ---------------------------------------------------------------------------
