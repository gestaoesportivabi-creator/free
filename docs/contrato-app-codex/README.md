# Contrato app ↔ Codex — `scout21.app-codex.v1`

Versão do documento: `1.0.0`  
Versão do contrato: `scout21.app-codex.v1`  
Branch de referência: `cursor/integracao-ciclo-25-12-9cba`  
HEAD de partida da reconciliação: `562f10fa95ef63a754e194c639c13f5044a93686`  
Estado: contrato reconciliado com a entrega do Codex. Telas ainda não implementadas.

Este diretório é a fronteira entre a frente do aplicativo Scout 21 e a frente do Codex. O aplicativo continua dono dos registros oficiais e das regras de acesso. O Codex fica com o canal WhatsApp, o processamento, a fila, o PDF de análise e a inteligência compartilhada. Não há segundo serviço de IA, outra fila de vídeo nem cadastro paralelo no aplicativo.

O navegador nunca fala com o Codex. O BFF do aplicativo (`/api/web-assistant/*`) é o único cliente desta API a partir da sessão do técnico.

Superfície já implementada pelo Codex, a reaproveitar: `GET /api/web-assistant/status`, `GET /api/web-assistant/history?teamId&after`, `POST /api/web-assistant/chat/stream`, `GET /api/teams/:id/tactical-memory`, tabela `scout21_dialog_v6`, cliente `scout21-shared.ts`. Análise, evento, relatório, treino além da memória tática e revisão ficam como extensão v1 pendente.

## Arquivos

| Arquivo | Papel |
|---|---|
| `INTEGRACAO-CODEX.md` | Documento de integração para o Codex, com pendências. |
| `openapi.yaml` | OpenAPI 3.1. Fonte da verdade do contrato. |
| `exemplos/` | JSON de pedido e resposta, inclusive o cenário Concórdia × Itajaí e um lance oficial de falta. `tactical-memory.json` é proposta do aplicativo, pendente de confirmação: o Codex não publicou o corpo dessa rota. |
| `dependencias-frente-codex.md` | Lista exata do que a frente do Codex precisa entregar. |
| `sql/` | Expand/rollback revisável de `scout21_dialog_v6`. Não aplicar. |

## Nomes que o contrato respeita

O contrato usa os nomes que já existem no repositório ou na homologação mapeada em 30/12/2026. Não inventa tabela paralela.

Conta e acesso, já no Prisma desta branch:

- `users`, `roles`, `tecnicos`, `clubes`, `equipes`, `jogadores`, `equipes_jogadores`
- `scout_subscriptions` (`plan`, `status`: `trialing` \| `active` \| `past_due` \| `canceled` \| `expired`)
- `email_auth_tokens` com `purpose` `magic_link` (TTL 15 min), `email_verify`, `password_reset`
- `POST /api/auth/register`, `POST /api/auth/magic-link`, `POST /api/auth/magic-link/verify`
- Papéis: `ESSENCIAL`, `COMPETICAO`, `PERFORMANCE`, `ATLETA`, `ADMINISTRADOR`
- Staff: `ESSENCIAL`, `COMPETICAO`, `PERFORMANCE`, `ADMINISTRADOR`

Partida e agenda, já no Prisma:

- `jogos` (`id`, `equipe_id`, `adversario`, `data`, `campeonato`, `gols_pro`, `gols_contra`, `video_url`, `status` varchar, `collection_phase`, `post_match_event_log`, `lineup`, `is_demo`)
- `jogos.status` continua varchar: `disponivel` \| `nao_executado` \| `em_andamento` \| `encerrado`
- `collection_phase`: `0` \| `1` \| `2`
- Fita oficial: `jogos.post_match_event_log` no vocabulário `PostMatchAction`
- Relógio de coleta: `clockSnapshot` — o contrato não o altera
- Posse publicada: `jogos.lineup.possessionSecondsWith` / `possessionSecondsWithout`, com `possessionSource: "video"`
- Agenda: `programacoes` e `programacoes_dias`
- Detector: `scout21.detector.v1` em `backend/contracts/detector-entrega.v1.schema.json`
- Revisão já existente: `LanceTipo` `troca` \| `desarme` \| `disputa` \| `gol`; `LanceStatus` / `RevisaoStatus` `pendente` \| `aceito` \| `rejeitado`; rota `/dashboard/revisao-whatsapp`
- Lance oficial da fita: `PostMatchAction` (`goal`, `passCorrect`, `falta`, `card`, `shotOn` e o restante). `Evento` aceita `tipo` da revisão, `post_match_action` da fita, ou os dois.

Homologação WhatsApp (ainda fora do Prisma desta branch; o Codex persiste):

- Função transacional `createCoach` — no cadastro web desta branch o mesmo efeito está inline em `POST /api/auth/register`: `User` (`ESSENCIAL`) + `Tecnico` + `Equipe` + `Subscription` (`trialing`, plano de `getTrialPlan()`, hoje `PERFORMANCE`)
- `WhatsappIdentity` / `wa_identities`: `phone` PK, `user_id` único, `verified_at`, `consent_at`
- `WhatsappSession` / `wa_signup_sessions`: `phone` PK, `step`, `payload` JSON, `expires` (10 min)
- `WhatsappReceipt` / `wa_receipts`: `id` PK (wamid), `received`
- Vínculo de conta existente por código de e-mail de 6 dígitos
- Comando `SAIR` desvincula o telefone e não apaga a conta

Canal já presente nesta branch, só em memória:

- `GET/POST /api/whatsapp/webhook`
- Opt-in `wa-experiencia-7d-1`, 7 dias, 3 clipes de 60 s
- Store em memória (`phoneE164`, `wamid`, jobs `recebido` \| `pronto` \| `falhou`)
- SQL ilustrativo `whatsapp_vinculos` / `whatsapp_video_direitos` — não aplicar

O contrato unifica o ponto de entrada: o telefone verificado vive em `wa_identities`. O opt-in de 7 dias e a cota de vídeo continuam prazos separados dos 30 dias de `scout_subscriptions`. Um prazo não mexe no outro.

## Superfícies

1. **Compatibilidade já implementada pelo Codex** (`/api/web-assistant/status`, `/api/web-assistant/history`, `/api/web-assistant/chat/stream`, `/api/teams/:id/tactical-memory`): sessão JWT do aplicativo. Sem HMAC. Cliente `scout21-shared.ts`. Persistência `scout21_dialog_v6`. O corpo de `tactical-memory` ainda não foi publicado; `{success, data:{jogos, treinos}}` é proposta do aplicativo. `status` no laboratório traz campos extras além dos três que o cliente lê. `chat/stream` recusa `Denied` com HTTP 403.
2. **Extensão v1 pendente** (`{CODEX_SERVICE_URL}/v1`): análise, evento, relatório, treino além da memória tática, revisão, conversa genérica, saúde. Não substitui a superfície 1.
3. **Serviço oficial do aplicativo** (`{SCOUT21_API_URL}/api/internal/codex/v1`): extensão pendente. O Codex lê identidade, elencos, jogos e assinatura. O aplicativo resolve o tenant. `equipe_id` vindo do telefone ou do navegador não comprova acesso.
4. **Canal WhatsApp**: o Codex recebe e envia. Cadastro novo chama `createCoach`. Conta existente confirma código de e-mail. `SAIR` remove `wa_identities`. Magic link de 15 min abre o aplicativo na tarefa.

## Autenticação

Superfície implementada: sessão do aplicativo (`Authorization: Bearer` JWT). Sem HMAC no browser.

Extensão v1 pendente, serviço a serviço. A fonte da verdade é `openapi.yaml` (`info.description` e `components.securitySchemes.assinaturaHmac`). Resumo:

Cabeçalhos obrigatórios em toda chamada serviço a serviço:

- `Authorization: Bearer <token de serviço>`
- `X-Scout21-Contract: scout21.app-codex.v1`
- `X-Scout21-Timestamp`: unix seconds
- `X-Scout21-Signature`: HMAC-SHA256 hex de `{timestamp}.{method}.{path}.{sha256(body)}`
- `X-Request-Id`: UUID; ecoado na resposta e em `erro.trace_id`
- `X-Scout21-User-Id`: UUID de `users.id` quando a operação é em nome de uma conta
- `Idempotency-Key`: obrigatório em POST/PUT/PATCH que criam ou confirmam

Desvio de relógio máximo: 300 s. Token de serviço não vai para o navegador, para o WhatsApp nem para log.

O token atual `X-Assistant-Token` / `ASSISTANT_SERVICE_TOKEN` permanece só na Assistant API legada (Telegram/Hermes). Esta frente não o reutiliza.

## Identificadores

- Conta, equipe, jogo, atleta, programação: UUID já usados em `users.id`, `equipes.id`, `jogos.id`, `jogadores.id`, `programacoes.id`
- Conversa, mensagem, análise, evento de análise, relatório, treino: UUID estável gerado pelo Codex
- Telefone: E.164, chave de `wa_identities.phone` (varchar 20)
- Recibo WhatsApp: wamid, chave de `wa_receipts.id`
- Mensagem do cliente: `client_message_id` único por conversa
- Lance oficial futuro: `client_event_id` único por partida (mesmo desenho de `docs/db` da branch `cursor/auditoria-banco-contratos-ec4d`; esta entrega não aplica SQL)

## Idempotência, ordem, concorrência, retomada

- Repetir POST com a mesma `Idempotency-Key` devolve o mesmo recurso e o mesmo status, sem criar segundo registro.
- wamid repetido: `wa_receipts` faz o webhook ignorar a segunda entrega.
- `client_message_id` repetido na mesma conversa devolve a mensagem original.
- Confirmar a mesma análise duas vezes não duplica `jogos` nem evento oficial.
- O servidor atribui `seq` monotônico por conversa. O cliente ordena por `seq`. Mensagem atrasada entra na posição do `seq`, não na hora de chegada.
- Análise e treino levam `versao`. Atualização simultânea sem a versão atual responde `409` `conflito_versao`.
- Retomada: `GET .../eventos?depois_de={seq}` ou SSE com `Last-Event-ID`. Recarregar a página recupera análise, revisão e conversa pelo servidor.
- Paginação: `cursor` opaco + `limite` (padrão 20, máximo 100) + `proximo_cursor`.

## Dado ausente, zero e menor

- `null` = indisponível / não medido. `0` = contagem apurada.
- Passe ausente no detector não vira zero.
- Evento não revisado ou estimado não entra em ranking nem em total oficial.
- Coleta manual existente não é sobrescrita. Conflito volta para decisão humana.
- Payload do Codex não leva `data_nascimento`, lesão, wellness nem foto, salvo o mínimo para casar `jogadores.numero_camisa`. Sem número, o atleta fica pendente. Não se infere atleta por rosto.
- Opt-in `wa-experiencia-7d-1` já declara autorização de imagem, inclusive de menor. Sem esse sim, não há job de vídeo.

## Compatibilidade de cadastro e vínculo

Cadastro novo pelo WhatsApp:

1. Sessão em `wa_signup_sessions` (expira em 10 min).
2. Código de e-mail de 6 dígitos.
3. `createCoach` na mesma transação: `users` + `tecnicos` + `equipes` + `scout_subscriptions`.
4. `users.email_verified_at` preenchido.
5. `wa_identities` 1:1 com `users.id`.
6. Material recebido antes do cadastro permanece rascunho e é recuperado depois, sem reenviar o vídeo.

Conta existente:

1. Não chama `createCoach`.
2. Não reseta `plan` nem `trial_ends_at`.
3. Confirma identidade por código de e-mail.
4. Se houver várias equipes, o técnico escolhe `equipe_ativa_id` antes de associar partida.

Acesso ao aplicativo:

- `POST /api/auth/magic-link` + `POST /api/auth/magic-link/verify`
- `EmailAuthToken.purpose = magic_link`, uso único, 15 min
- O link abre a tarefa (`/dashboard/assistente`, `/dashboard/revisao-whatsapp`, jogo ou treino), autenticando de novo no servidor

`SAIR`:

- Apaga ou invalida `wa_identities` daquele telefone
- Não apaga `users`, equipes, jogos, conversa salva nem treino
- O telefone perde o contexto; a conta no aplicativo permanece

## Versionamento

- Cabeçalho `X-Scout21-Contract` obrigatório.
- Campo `contrato` em toda resposta de recurso: `scout21.app-codex.v1`.
- Mudança incompatível sobe para `scout21.app-codex.v2` e outro prefixo `/v2`.
- Campo novo opcional pode entrar em `v1`. Campo obrigatório novo exige versão nova.
- `GET /v1/saude` devolve `contrato`, `versao_servico` e `modo` (`simulador` \| `integrado`).

## O que esta entrega não faz

Não implementa tela, simulador nem rota. Não aplica `schema.sql` nem o SQL revisável de `sql/`. Não escreve no Postgres do preview/produção. Não chama Hermes, Codex, GPT, Stripe, Meta, WhatsApp real ou e-mail real.

## Como validar o arquivo

```bash
npx --yes @redocly/cli lint docs/contrato-app-codex/openapi.yaml
```

Os exemplos em `exemplos/` devem continuar válidos contra os schemas de `openapi.yaml`.
