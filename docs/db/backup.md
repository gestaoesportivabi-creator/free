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
2. `docs/db/001_jogo_status.sql`
3. `docs/db/001_jogo_status_backfill.sql`
4. Conferir `SELECT status, COUNT(*) FROM jogos GROUP BY 1`.
5. `docs/db/003_indices_unicos.sql` só se os SELECT de duplicata voltarem vazios.
6. `docs/db/002_ux_lote.sql` quando o lote de UX for entrar. A extensão `btree_gist` precisa existir para o EXCLUDE de período aberto.

## Rollback

- Status: `docs/db/001_jogo_status_rollback.sql`
- Índices: `docs/db/003_indices_unicos_rollback.sql`
- Lote UX: `docs/db/002_ux_lote_rollback.sql`
- Se o backfill corromper linhas: restaurar o dump ou o PITR. Não improvisar UPDATE em produção.

## O que este agente não fez

Não rodou migração, backfill, dump nem `prisma db push`. Não escreveu no banco.
