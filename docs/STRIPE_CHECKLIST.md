# Checklist Stripe — secrets, QA e rollback

PR de trabalho: billing do [#25](https://github.com/gestaoesportivabi-creator/free/pull/25) atualizado sobre a `main`.  
O [#25](https://github.com/gestaoesportivabi-creator/free/pull/25) permanece aberto. **Não mergear. Não fazer deploy de produção. Não ativar Stripe live. Não criar cobrança. Não criar conta trial.**

SQL: [`docs/STRIPE_PR25.sql`](./STRIPE_PR25.sql) — **não executar** daqui.  
Setup original: [`docs/STRIPE_SETUP.md`](./STRIPE_SETUP.md).

Sem as variáveis abaixo o app segue igual: checkout/portal desligados, webhook `503`, botões de pagamento ocultos.

PRO neste código = plano Scout `PERFORMANCE`.

---

## 1. Secrets (valores nunca no git)

Onde colar: Vercel → projeto de produção do Scout 21 → **Settings → Environment Variables**.  
Marcar **Sensitive** em `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET`.  
Nenhuma destas usa prefixo `VITE_`. Depois de salvar, redeploy do ambiente correspondente.

| Variável | Obrigatória para | Preview (este PR) | Production | Origem |
|----------|------------------|-------------------|------------|--------|
| `STRIPE_SECRET_KEY` | checkout e portal | só `sk_test_...` se for testar pagamento | **não** colocar `sk_live_...` neste ciclo | Stripe → Developers → API keys, **modo teste** |
| `STRIPE_PRICE_ID_PRO` | checkout | `price_...` de teste, recorrente | só depois do go-live | Stripe → Product catalog → preço PRO |
| `STRIPE_WEBHOOK_SECRET` | webhook | `whsec_...` do endpoint de **teste** / preview | `whsec_...` do endpoint de produção, só no go-live | Stripe → Developers → Webhooks → Signing secret |
| `ADMIN_PRO_EMAILS` | Admin PRO por e-mail | opcional; só contas **já cadastradas** | idem | lista interna, vírgulas |
| `FRONTEND_URL` | URLs de retorno do checkout/portal | URL do preview | valor já existente de produção | Vercel |

Regras:

1. Preview e Production **não** compartilham a mesma chave. Preview = teste. Live só em Production, e só com OK do Bruno.
2. Sem `STRIPE_SECRET_KEY` + `STRIPE_PRICE_ID_PRO`, `POST /api/billing/checkout` responde 503.
3. Sem `STRIPE_SECRET_KEY`, `POST /api/billing/portal` responde 503.
4. Sem `STRIPE_WEBHOOK_SECRET`, `POST /api/stripe/webhook` responde 503.
5. Não colar chave live, não criar produto live, não abrir Checkout real neste PR.

### Webhook (modo teste, quando for a hora)

- URL de produção (não ligar agora): origem de `FRONTEND_URL` + `/api/stripe/webhook`
- Eventos: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
- A rota precisa do **corpo cru**. No preview, se o webhook devolver `raw_body_required`, o parser da Vercel comeu o body — isso bloqueia go-live até corrigir. Não tratar 200 de evento fictício como conta ativada.

### Portal

Stripe → Settings → Billing → Customer portal, **no mesmo modo** das chaves (teste agora). Permitir cancelar e atualizar cartão.

---

## 2. QA (depois do preview, sem trial novo)

Conta: `qa.scout21+jose` (ver `AGENTS.md` e `docs/PASS10_FINAL_BUGS_1_5.md`). **Não** criar trial novo.

Ordem, só com chaves **de teste** no Preview:

1. Sem secrets Stripe: login QA, banner de trial/expirado **sem** botão de pagar; `GET /api/me/subscription` com `billing.checkoutEnabled = false`.
2. Com secrets de teste: botão **Assinar o plano PRO** só se `checkoutEnabled`. Checkout hospedado de teste, cartão `4242…`. Confirmar webhook e `provider = stripe` **só** nessa conta QA.
3. **Gerenciar assinatura** abre o portal de teste. Cancelar no portal → status `canceled`.
4. Admin em `ADMIN_PRO_EMAILS` continua PRO mesmo com webhook `customer.subscription.deleted`.
5. Não usar cliente real. Não disparar live.

SQL de `docs/STRIPE_PR25.sql` fica para o Bruno, à mão, depois do backup. Índices são opcionais.

---

## 3. Rollback (exato)

Fazer nesta ordem. Não apagar o [#25](https://github.com/gestaoesportivabi-creator/free/pull/25).

### A. Antes de qualquer merge (estado atual desejado)

1. Não mergear este PR nem o #25.
2. Não colocar `sk_live_` / `whsec_` de produção.
3. Se o Preview recebeu secrets de **teste**, removê-los no Environment Variables do Preview e redeploy do preview. Production intacta.

### B. Se este PR (ou o #25) tiver sido mergeado na `main` e já deployado

1. Vercel → Deployments → o deployment **anterior** da `main` (`a67e386` ou o que estiver em produção imediatamente antes) → **Promote / Rollback**. Isso tira checkout, portal e webhook do ar.
2. Stripe Dashboard → Developers → Webhooks → **desativar ou apagar** o endpoint de produção `/api/stripe/webhook` (teste e, se alguém tiver criado, live).
3. Vercel Production: **apagar** `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID_PRO`, `STRIPE_WEBHOOK_SECRET` e, se tiver sido adicionada só para isto, `ADMIN_PRO_EMAILS`. Redeploy.
4. Git: `git revert -m 1 <sha-do-merge>` na `main` (precisa de OK do Bruno). Não force-push.
5. Banco: **não** dropar colunas (`provider*` já existiam antes do billing). Se os índices opcionais tiverem sido criados, o Bruno pode rodar o `DROP INDEX` comentado em `docs/STRIPE_PR25.sql`.
6. Linhas com `provider = 'stripe'` **não** voltam sozinhas. Listar e corrigir à mão, conta a conta. Sem `UPDATE` em massa.

### C. O que o rollback de código **não** desfaz

- Cobrança já capturada no Stripe (reembolso é no Dashboard, à mão).
- Customer / subscription já criados no Stripe.
- E-mail de recibo já enviado pelo Stripe.

---

## 4. Fora deste ciclo

- Merge na `main`
- Deploy de produção
- Stripe live
- Qualquer `INSERT`/`UPDATE`/`CREATE INDEX` em banco
- Conta trial nova
