# Fase 2 — contrato de código (não publicar nesta branch)

O banco da fase 1 já tem `jogos.status` varchar e `jogos.status_v2` enum, lado a lado. O app no ar continua lendo e gravando só `status`.

Esta fase **não** entra no código enquanto o preview e a produção compartilham o Postgres atual. O Prisma desta branch lê `status` como `String`.

## O que o código da fase 2 fará, depois de um banco separado ou da fase 1 aplicada

1. Toda gravação de status escreve os dois campos: `status` no varchar antigo (`disponivel`, `em_andamento`, `encerrado`, `nao_executado`) e `status_v2` no enum.
2. A leitura prefere `status_v2`. Se vier nulo, cai no varchar.
3. `started_at`, `ended_at` e `finalized_at` passam a ser gravados. Até lá a API infere o ciclo pela fita e pelo relógio.
4. O PUT da coleta continua gravando `post_match_event_log`. `jogos_lances` só vira fonte quando esse PUT também gravar nela, inclusive o `client_event_id` do aparelho.
5. Edição de lance grava `jogos_lances_edicoes` com before/after.
6. Períodos em quadra passam a ser escritos em `jogos_periodos_quadra` junto com ENTRADA/SAIDA.
7. Wellness sem login usa `wellness_resposta_tokens`. O envio da Meta continua desligado.

## O que esta branch não faz

Não declara `status` como enum no Prisma. Não lê `status_v2` nem as colunas de marco. Não troca a fita JSON.

## Verificação, depois do deploy da fase 2

```sql
-- Os dois campos preenchidos e coerentes no mapa legado.
SELECT COUNT(*) AS status_v2_nulo FROM jogos WHERE status_v2 IS NULL;

SELECT status, status_v2, COUNT(*)
FROM jogos
GROUP BY 1, 2
ORDER BY 1, 2;
```

Lock: nenhum. A fase 2 não roda DDL nem DML. O dual-write é só `UPDATE`/`INSERT` de linha, o mesmo lock de hoje.

Tempo: o do deploy do código. Sem janela de manutenção se a fase 1 já estiver no ar, porque o varchar antigo continua válido.

Rollback: `fase2_rollback.md`. Volta o código a ler e gravar só `jogos.status`. Não apaga `status_v2`.
