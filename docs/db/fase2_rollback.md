# Fase 2 — rollback

Volta o código a ler e gravar só `jogos.status` (varchar). Não apaga `status_v2`, `started_at`, `ended_at` nem `finalized_at`. A fase 1 permanece no banco.

## O que o código volta a fazer

1. Gravar apenas `jogos.status` com `disponivel`, `em_andamento`, `encerrado`, `nao_executado`.
2. Ler `jogos.status`. Ignorar `status_v2` na API.
3. Não gravar os três marcos de tempo.
4. Continuar com a fita em `post_match_event_log`. Não passar a depender de `jogos_lances`.

O trigger `jogos_status_v2_from_legacy` da fase 1 pode ficar: ele só espelha o varchar em `status_v2` e não muda a coluna antiga.

## Como voltar

Republicar o SHA anterior à fase 2 (o que ainda lê `status` como texto). Sem SQL de contração. Sem `DROP COLUMN`.

## Lock e tempo

Lock: nenhum. Não há DDL nem DML.

Tempo: o do deploy do SHA anterior. Sem janela de manutenção. O app no ar já sabe gravar o varchar.
