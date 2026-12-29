# Auditoria de banco — 29/12/2026

Branch: `cursor/auditoria-banco-contratos-ec4d`. Sem merge. Sem PR para a main. SQL só nesta pasta. Nada aplicado.

## Preview e produção

Mesmo banco. `DATABASE_URL`: host `aws-1-us-east-1.pooler.supabase.com`, banco `postgres`, projeto `mymuvraqtnoqrtuzoimj`.

O build da Vercel **não** roda migrate, `db push`, seed nem backfill. Install e build só fazem `prisma generate` e compilam. O risco do preview é o app apontar para o Postgres de produção, e um Prisma com enum falhar ao ler `jogos.status` varchar.

## Prisma desta branch

`Jogo.status` continua `String?` varchar. Sem `status_v2`, sem `startedAt` no schema. O client lê o banco atual.

## Expand / contract

| Fase | Arquivos | O que faz |
|---|---|---|
| 1 aditiva | `fase1_expand.sql`, `fase1_expand_backfill.sql`, `fase1_expand_rollback.sql`, `fase1_verificar.sql` | Colunas e tabelas novas. `status` varchar intacto. `status_v2` enum ao lado. View de faltas lê a fita JSON e lances novos que ainda não estão na fita. |
| 2 código | `fase2_contrato.md`, `fase2_rollback.md` | Contrato: escrever os dois campos, ler o novo. Rollback: código volta a só `jogos.status`, sem apagar `status_v2`. Lock nenhum. Não publicado aqui. |
| 3 contração | `fase3_contract.sql`, `fase3_contract_rollback.sql`, `fase3_verificar.sql` | Só depois do deploy estável da fase 2. Remove o varchar. |

Lote de UX na fase 1: `jogos_periodos_quadra`, `jogos_lances` com `client_event_id` único por partida, `jogos_lances_edicoes`, view `jogos_faltas_periodo`, `wellness_resposta_tokens`.

Relógio de `jogos_eventos`: MM:SS absoluto; 2º tempo começa em 20:00. Titular em `lineup.players` sem `ENTRADA` ganha período a partir de 0. Períodos do mesmo atleta não se sobrepõem (`EXCLUDE` com `int4range`). Id repetido na fita aborta o backfill. A view deduplica por `client_event_id` e pelo payload, inclusive lance sem `id` no JSON. A verificação falha se a view passar da fita.

Índices únicos de wellness: `003_indices_unicos.sql`, só se os SELECT de duplicata voltarem vazios. Podem ir depois da fase 1.

## Ordem segura

1. Backup (`backup.md`).
2. Separar o banco do preview, se o Bruno quiser preview desta linha. Sem isso, não publicar schema que o banco atual não leia.
3. Fase 1 + backfill + verificação, com o app atual no ar.
4. Fase 2: código dual-write, deploy estável.
5. Fase 3 só então.

Não existe ordem segura do tipo “troca a coluna para enum e depois publica o código”: o app no ar grava varchar.

## O que ficou só proposta

Aplicar SQL. Dual-write. Fase 3. Separar o banco do preview. Token de wellness no WhatsApp.
