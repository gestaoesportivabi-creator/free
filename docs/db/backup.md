# Backup antes de qualquer SQL em produção

Preview e produção apontam para o mesmo Postgres. Qualquer escrita no preview escreve em produção. Este lote **não** foi aplicado.

## Antes

1. Confirmar no painel do Supabase que o projeto é `mymuvraqtnoqrtuzoimj`, banco `postgres`.
2. Anotar o horário em America/Sao_Paulo.
3. Gerar dump lógico na ligação direta (session), sem pooler de transação:

```bash
pg_dump "$DIRECT_URL" --format=custom --no-owner --file="scout21-antes-status-$(date +%Y%m%d-%H%M).dump"
```

4. Conferir se o arquivo abre: `pg_restore --list scout21-antes-status-….dump | head`.
5. Guardar o dump fora da VM. Não commitar dump nem URL.
6. Se o plano tiver PITR, anotar o timestamp UTC do ponto de restauração.

## Ordem

1. Backup.
2. `docs/db/fase1_expand.sql`
3. `docs/db/fase1_expand_backfill.sql`
4. `docs/db/fase1_verificar.sql`
5. `docs/db/003_indices_unicos.sql` só se os SELECT de duplicata voltarem vazios.
6. Fase 2: código, descrito em `fase2_contrato.md`. Não publicar antes da fase 1. Rollback de código: `fase2_rollback.md`.
7. Fase 3 só depois do deploy estável da fase 2: `fase3_contract.sql` e `fase3_verificar.sql`.

## Rollback

- Fase 1: `fase1_expand_rollback.sql`
- Fase 2: `fase2_rollback.md` (só código; `status_v2` fica)
- Índices: `003_indices_unicos_rollback.sql`
- Fase 3: `fase3_contract_rollback.sql`
- Se o backfill corromper linhas: restaurar o dump ou o PITR.

## O que este agente não fez

Não rodou migração, backfill, dump nem `prisma db push`. Não escreveu no banco.
