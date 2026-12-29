# Auditoria de banco — 29/12/2026

Branch de trabalho: `cursor/auditoria-banco-contratos-ec4d`, a partir de `cursor/integracao-ciclo-25-12-9cba` (`42b46c7`). Sem merge. Sem PR para a main. SQL de produção só nesta pasta, para o Bruno revisar.

## Preview e produção

São o **mesmo banco**.

| Ambiente | Variável | Host | Banco |
|---|---|---|---|
| Preview | `DATABASE_URL` | `aws-1-us-east-1.pooler.supabase.com` | `postgres` |
| Produção | `DATABASE_URL` | `aws-1-us-east-1.pooler.supabase.com` | `postgres` |
| Preview | `DIRECT_URL` | `db.mymuvraqtnoqrtuzoimj.supabase.co` | `postgres` |
| Produção | `DIRECT_URL` | `aws-1-us-east-1.pooler.supabase.com` (porta 5432) | `postgres` |

O usuário do pooler é o do projeto `mymuvraqtnoqrtuzoimj` nos dois ambientes. Host de `DIRECT_URL` difere (direto vs pooler session), o projeto e o banco são os mesmos. Por isso nenhuma migração e nenhum backfill rodaram no preview nem em produção.

O `.env.example` do backend já diz: mesmo banco para local e produção.

## Antes

`backend/prisma/schema.prisma`, modelo `Jogo`:

- `status` é `String?` default `"encerrado"`. Valores em uso: `disponivel`, `em_andamento`, `encerrado`, `nao_executado`.
- Sem `startedAt`, `endedAt`, `finalizedAt`.
- Default `"encerrado"` faz partida nova nascer como encerrada se o insert não gravar status.
- A leitura infere status a partir de fita, relógio e estatística. Uma partida que nunca começou, gravada `em_andamento`, aparecia como incompleta / em andamento.
- Lances vivem em `jogos.post_match_event_log` (JSON). `jogos_eventos` guarda só ENTRADA/SAIDA de tempo em quadra (`minuto` + `segundo`), não o lance do scout.
- `GET /matches` omite o log e manda `postMatchEventCount`. `GET /matches/:id` já devolvia lista, inclusive vazia. Texto JSON ainda aparecia em alguns caminhos do front.
- Front: calendário, Dados do Jogo e próximo jogo tinham funções parecidas, não uma só.
- Wellness: lista vazia gerava `console.warn` no GET. PSE/PSR/sono não tinham unique por atleta e dia.

### FKs e onDelete (antes)

- `jogos.equipe_id` sem `onDelete` (restrict implícito).
- `equipes.tecnico_id` e `equipes.clube_id` sem cascade.
- `programacoes`, `campeonatos`, `metas_estatisticas` sem cascade na equipe.
- Filhos de jogo (`estatisticas`, `eventos`, PSE/PSR de jogo) já cascateiam.

### Índices quentes (antes)

- Partidas por time e data: `@@index([equipeId, data(sort: Desc)])` existe.
- Lances por partida: o log é JSON na própria linha; `jogos_eventos` ganhou índice em 2026-10-19.
- Wellness por atleta e data: `bem_estar_diario` tem unique `(jogador_id, data)` e índice `(jogador_id)`. PSE/PSR/sono só `(equipe_id, data)` e `(jogador_id)`.

### Campos mortos, JSON, fuso, tenant

- `jogadores.idade` duplica `data_nascimento`.
- `jogos.resultado` default de leitura `'E'` mesmo sem placar.
- `collection_phase` sobrepõe o relógio.
- JSON que pede tabela: `post_match_event_log`, `lineup`, `substitution_history`, `player_relationships`, `max_loads_json`, `campeonatos.dados`.
- Vários `created_at` sem `timestamptz`. `jogos.data` é `date`, correto para o dia civil. Sessão do banco em UTC; o adapter formata a data em UTC para não voltar um dia no Brasil.
- `jogadores` não tem `equipe_id`: o tenant passa por `equipes_jogadores`. `competicoes.nome` é unique global.
- RLS existe em migração antiga; o isolamento efetivo da API é o `tenantMiddleware`.

## Depois (nesta branch, ainda sem aplicar no banco)

Schema Prisma proposto:

- Enum `JogoStatus`: `AGENDADA`, `EM_ANDAMENTO`, `INTERVALO`, `ENCERRADA`, `FINALIZADA`, `CANCELADA`. Default `AGENDADA`.
- `startedAt`, `endedAt`, `finalizedAt` em `timestamptz`.
- `Jogo.equipe` com `onDelete: Cascade`. `competicao` com `SetNull`.
- Índice `(equipeId, status)`.
- Unique de wellness por atleta/dia ou jogo/atleta.
- Tabelas novas do lote de UX (ainda só no schema e no SQL revisável):
  - `jogos_periodos_quadra`: atleta, partida, `entrada_seg`, `saida_seg`.
  - `jogos_lances`: `client_event_id` único por partida.
  - `jogos_lances_edicoes`: before/after de cada correção.
  - `wellness_resposta_tokens`: um token por atleta e dia (só o hash), hash único.
- Faltas por período: view `jogos_faltas_periodo`, derivada da fita. Sem tabela. A fita grava `action = 'falta'` e `period` `1T`/`2T`.

API:

- DTOs zod em `backend/src/contracts/matchContract.ts`. Espelho de tipos no front.
- POST/PUT `/matches` validam o corpo. `postMatchEventLog` vira lista.
- Leitura devolve o enum novo. Gravação, enquanto a coluna for varchar, continua `disponivel` / `em_andamento` / `encerrado` / `nao_executado`, para não quebrar o app que ainda está no ar.

Front:

- `shared/matchLifecycle.ts` é a fonte do status.
- `resolveMatchBoard` alimenta próximo jogo, calendário e Dados do Jogo.
- GET com lista vazia não avisa no console.

## Riscos

- Preview = produção. Deploy desta branch no preview com Prisma Client gerado contra o enum **quebra a leitura** enquanto a coluna for varchar. Não publicar este SHA no preview antes do SQL.
- Backfill usa `created_at` como aproximação de `started_at` quando o relógio não gravou o instante. Não inventa o segundo exato do apito.
- Unique de PSE/PSR/sono falha se já houver duplicata. Rodar os SELECT de `003_indices_unicos.sql` antes.
- `EXCLUDE` de período aberto pede `btree_gist`.
- `DROP COLUMN status` no backfill apaga o índice `(equipe_id, status)` criado em `001_jogo_status.sql`. O backfill recria o índice no fim.
- Demo do onboarding grava `encerrado` por SQL cru, porque a coluna de produção ainda é varchar.
- Cascade de `jogos.equipe_id` apaga partidas se a equipe for apagada. Hoje o delete da equipe já é raro; mesmo assim o Bruno confirma.
- `jogos_lances` duplica a fita JSON até o código passar a gravar na tabela. O JSON continua a fonte até essa troca.

## Ordem de execução (Bruno, em produção, depois do backup)

1. Backup (`docs/db/backup.md`).
2. `001_jogo_status.sql`
3. `001_jogo_status_backfill.sql`
4. Conferir contagem por status. Partida nunca iniciada tem de estar `AGENDADA`.
5. `003_indices_unicos.sql` se não houver duplicata.
6. Publicar o código que lê o enum.
7. `002_ux_lote.sql` quando o lote de UX for implementado. Pode ir antes do código de UX: as tabelas novas não mudam a coleta atual. SQL e rollback: `002_ux_lote.sql` / `002_ux_lote_rollback.sql`.

Rollback na ordem inversa: `002` → `003` → `001`.

## O que ficou só proposta

- Aplicar qualquer SQL.
- Trocar a gravação da coluna `status` para o enum (hoje a API ainda grava o varchar antigo).
- Normalizar de fato os lances para `jogos_lances` no PUT.
- Tirar JSON de lineup, substituições e relações.
- `timestamptz` em todo `created_at`.
- Unique e cascade restantes (`equipes.tecnico_id`, programações, campeonatos).
- Token de wellness no WhatsApp: a tabela está no SQL; o envio da Meta continua desligado.
- Endpoint único de próximo jogo: o front usa `resolveMatchBoard`; a API ainda lista partidas e o cliente deriva.
