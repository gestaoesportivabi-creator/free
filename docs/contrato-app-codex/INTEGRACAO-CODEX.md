# Integração app ↔ Codex

Documento de integração da frente do aplicativo com a entrega do Codex.  
Contrato: `scout21.app-codex.v1`  
Branch: `cursor/integracao-ciclo-25-12-9cba`  
HEAD de partida desta reconciliação: `562f10fa95ef63a754e194c639c13f5044a93686`  
Estado: documento para revisão. Telas ainda não implementadas nesta etapa.

O serviço isolado do Codex não é URL pública. O site publicado não se conecta ao laboratório. Sem Hermes, sem chave de API paga, sem Meta/WhatsApp real, sem e-mail real, sem Stripe.

## Arquitetura final proposta

O treinador usa o mesmo assistente no WhatsApp e no aplicativo. A fronteira já implementada pelo Codex é a API de compatibilidade do app:

- `GET /api/web-assistant/status`
- `GET /api/web-assistant/history?teamId&after`
- `POST /api/web-assistant/chat/stream`
- `GET /api/teams/:id/tactical-memory`

O navegador fala só com o BFF do Scout 21, autenticado pela sessão. A identidade, a equipe e a assinatura saem do servidor. A tela não recebe chave de IA, telefone nem acesso à VPS.

O cliente de referência é `scout21-shared.ts`: `sharedAssistant('/api', equipeAtiva.id, fetchAutenticado)`. O simulador do aplicativo, quando for implementado, reproduz exatamente esse contrato.

O aplicativo continua dono de `users`, `equipes`, `jogos`, `post_match_event_log`, `lineup`, `programacoes` e `clockSnapshot`. O Codex persiste turnos em `scout21_dialog_v6`. Análise de vídeo, revisão, PDF de análise e publicação oficial seguem extensão v1 pendente.

Nesta branch (`562f10f`) o BFF ainda chama Hermes em `backend/src/services/webAssistant.service.ts`. A troca pelo serviço Codex é etapa posterior, depois da revisão deste documento.

## Componentes implementados

Já entregues pelo Codex em homologação isolada (não estão neste repositório nesta branch):

- Conversa por treinador e equipe.
- Rotas `status`, `history`, `chat/stream` e `tactical-memory`.
- Tabela `scout21_dialog_v6` com `UNIQUE(owner_id, source, external_id)`.
- Cliente `scout21-shared.ts`.
- Auth: usuário ativo, `emailVerifiedAt`, assinatura não expirada; para `source=wa`, identidade WhatsApp do telefone; equipe do técnico dono.
- Lock `pg_advisory_xact_lock` por owner+team.
- Idempotência por `messageId` / `Idempotency-Key`.
- Estados `pending`, `done`, `unavailable`, `cancelled`.
- `CANCELAR`, `RETOMAR TREINO`, `ÚLTIMA RESPOSTA`.
- Consulta de placar e treinos com Codex indisponível.
- Ensaio Concórdia: gol do Itajaí em 1:28:39; resposta do app coincidiu com a do WhatsApp.

Já existentes no repositório desta branch, reaproveitáveis:

- Rotas atuais `/api/web-assistant/status` e `/api/web-assistant/chat/stream` (ainda Hermes).
- JWT, tenant, assinatura, `GET /api/teams/:id`.
- Revisão WhatsApp em `/dashboard/revisao-whatsapp` (`LanceTipo`).
- Fita oficial `PostMatchAction`.
- Magic link 15 min, `createCoach` inline no register.

Ainda não implementado nesta frente: telas novas, simulador, troca do Hermes, análise/evento/relatório/revisão via Codex.

## Arquivos alterados

Nesta etapa, só documentação e contrato:

- `docs/contrato-app-codex/INTEGRACAO-CODEX.md` (este arquivo)
- `docs/contrato-app-codex/openapi.yaml`
- `docs/contrato-app-codex/README.md`
- `docs/contrato-app-codex/dependencias-frente-codex.md`
- `docs/contrato-app-codex/exemplos/web-assistant-status.json`
- `docs/contrato-app-codex/exemplos/web-assistant-history.json`
- `docs/contrato-app-codex/exemplos/web-assistant-chat-pedido.json`
- `docs/contrato-app-codex/exemplos/tactical-memory.json`
- `docs/contrato-app-codex/sql/README.md`
- `docs/contrato-app-codex/sql/scout21_dialog_v6_expand.sql`
- `docs/contrato-app-codex/sql/scout21_dialog_v6_rollback.sql`

Nenhum arquivo de tela, coleta, timer ou pós-jogo foi alterado. `schema.sql` de homologação não foi aplicado.

## Contratos das APIs

Fonte: `docs/contrato-app-codex/openapi.yaml`.

### Implementado (reaproveitar)

| Operação | Auth | Contrato |
|---|---|---|
| `GET /api/web-assistant/status` | Sessão JWT | Cliente lê `data.enabled`, `data.historyEnabled`, `data.provider=codex`. O laboratório também devolve `userId`, `userName`, `role`, `userType`, `equipeCount`, `youtubeScoutEnabled`, `videoCount` e `lastMatch`. Os extras permanecem. |
| `GET /api/web-assistant/history?teamId&after` | Sessão JWT | `data.items`, `data.after`, `data.hasMore`. Até 50 turnos, `seq` crescente |
| `POST /api/web-assistant/chat/stream` | Sessão JWT | Corpo `teamId`, `messageId`, `messages`. SSE com um bloco e `[DONE]`. Header `X-Message-Id`. `Denied` (mesmo `messageId` com outro texto ou outra equipe) devolve HTTP 403 no laboratório. |
| `GET /api/teams/:id/tactical-memory` | Sessão JWT | A rota existe. O JSON de resposta não foi publicado. `{success, data:{jogos, treinos}}` é proposta do aplicativo, pendente de confirmação. |

Turno: `seq`, `source` (`wa`\|`app`), `question`, `answer`, `state`, `game_id`, `created`.

### Extensão v1 pendente para o Codex

Análise, evento, relatório, treino além da memória tática, revisão/publicação, PDF protegido, `/v1/conversas`, vínculo HTTP `SAIR`, `createCoach` HTTP interno, HMAC serviço a serviço. Schemas permanecem em `openapi.yaml` marcados como pendentes. Não substituem as rotas acima.

Cliente:

```ts
const chat = sharedAssistant('/api', equipeAtiva.id, fetchAutenticado);
const status = await chat.status();
const pagina = await chat.history(0);
const messageId = crypto.randomUUID();
const resposta = await chat.ask(pergunta, messageId);
const atualizacoes = await chat.history(pagina.after);
```

`messageId` precisa caber em `[-a-zA-Z0-9_]{8,80}`. UUID com hífen cabe.

## Estruturas JSON

Ver `exemplos/web-assistant-status.json` (inclui os campos extras do laboratório), `web-assistant-history.json`, `web-assistant-chat-pedido.json`. `exemplos/tactical-memory.json` e o schema `TacticalMemoryEnvelope` são proposta do aplicativo, pendente de confirmação: o Codex não publicou o corpo real dessa rota.

Tabela `scout21_dialog_v6`: `seq`, `owner_id`, `team_id`, `source`, `external_id`, `question`, `answer`, `state`, `game_id`, `created`, único `(owner_id, source, external_id)`.

Confirmações que permanecem:

- Vídeo do Itajaí: `duracao_s=5400` cobre o gol em `tempo_video_s=5319` (1:28:39).
- Lance oficial aceita `post_match_action` `passCorrect`, `falta`, `card`, `shotOn` sem `LanceTipo`.

## Autenticação necessária

Superfície implementada: sessão do aplicativo (`Authorization: Bearer` JWT). O BFF resolve o usuário. Sem token de IA no browser.

`check` do Codex: user ativo, `emailVerifiedAt`, assinatura não expirada; `source=wa` exige identidade WhatsApp; equipe pertence ao técnico do owner.

HMAC `{timestamp}.{method}.{path}.{sha256(body)}`, desvio 300 s, permanece só na extensão v1 pendente de serviço a serviço. Não se aplica às quatro rotas já entregues.

Sem login, equipe fora do escopo e assinatura inválida foram recusados no ensaio do Codex.

## Identificadores utilizados

- `teamId` / `equipes.id`
- `owner_id` do técnico
- `seq` serial do turno
- `messageId` / `external_id` idempotente
- `source` `app` \| `wa`
- `game_id` opcional
- `X-Message-Id` na resposta do stream
- UUID de `users`, `jogos`, `jogadores` nos registros oficiais do app

## Eventos de sincronização

- Após `chat/stream`, reconsultar `history(after)`.
- Ao voltar à aba, reconsultar.
- Enquanto houver `pending`, reconsultar.
- Mesclar por `seq` para não duplicar.
- Troca de conta ou equipe: cancelar requests, limpar tela, reconstruir conversa autorizada.
- Sync do app não dispara WhatsApp.
- Não usar cache antigo do navegador (`scout21-assistant-chat:`) como contexto. Esse cache não foi migrado nem apagado.

## Estados de processamento

Turno: `pending` → `done` \| `unavailable` \| `cancelled`.

- Uma pendência por equipe: "Uma resposta está em andamento."
- Pendência com mais de 5 minutos vira `cancelled`.
- `CANCELAR` encerra pendentes e preserva histórico e treinos.
- Codex indisponível grava `unavailable`: "Codex indisponível. Histórico, placar e treinos salvos continuam disponíveis."
- A UI não mostra pedido em andamento como resposta concluída.
- Contexto de trabalho: 4 últimos turnos táticos, expira após 10 minutos de inatividade.

Análise de vídeo (`recebido`…`falhou`) é extensão pendente.

## Regras de autorização

- Autorização no servidor em cada operação.
- `teamId` do browser ou do telefone não comprova acesso.
- Acesso testado: treinador com equipe própria. Atletas e outros perfis exigem testes próprios.
- Dados de saúde e de menores: exposição mínima. Indicadores oficiais seguem permissão do app.
- Sem e-mail verificado ou assinatura expirada: escrita bloqueada; histórico conforme a regra do Codex (`historyEnabled`).

## Estratégia de persistência

- Turnos: `scout21_dialog_v6` no serviço do Codex.
- Oficial: Postgres do app (`jogos`, fita, agenda). Preview = produção: nada aplicar agora.
- `schema.sql` de homologação tem trava `conta_hml` e **não** se aplica em preview nem produção.
- Migração futura do app, se o Bruno autorizar: `sql/scout21_dialog_v6_expand.sql` com rollback `sql/scout21_dialog_v6_rollback.sql`. Não aplicada.
- `SALVAR TREINO` não grava `programacoes`.
- Publicação de vídeo no scout oficial continua fluxo próprio, com revisão humana.

## Tratamento de erros

- HTTP não OK: o cliente `scout21-shared.ts` lança `Assistente Scout21 · HTTP {status}`.
- Stream sem `[DONE]` ou sem texto: "Resposta incompleta. Consulte o histórico."
- Mesmo `messageId` com outro texto ou outra equipe: `Denied`. O laboratório responde HTTP 403. O OpenAPI desta rota não trata 409 como comportamento atual.
- Pergunta fora de 1–255 caracteres, ou com `@`, URL, senha, token, CPF, 9 dígitos, `<>`: recusa.
- Codex fora: turno `unavailable`; histórico, placar e treinos salvos seguem.
- Sem equipe selecionada: o cliente recusa antes da rede.

## Estratégia de repetição de requisições

- Repetição de rede: mesmo `messageId` e mesmo conteúdo. Devolve a resposta anterior ou "Solicitação em andamento."
- Nova pergunta: outro `messageId`.
- History: `after` = `seq-1` do primeiro `pending`, senão o último `seq`.
- Não reenviar pergunta automaticamente se o stream cair; consultar o histórico.
- Extensão pendente (análise/revisão) mantém `Idempotency-Key` do OpenAPI.

## Necessidades ainda pendentes do Codex

Ver a seção literal **PENDÊNCIAS PARA A FRENTE DO CODEX**. Análise, evento, relatório, revisão, PDF, vídeo no chat, URL pública de homologação para o BFF, HMAC interno, e testes de atleta/outros perfis ainda não estão na entrega atual.

## Exemplos de requisições e respostas

Status:

```http
GET /api/web-assistant/status
Authorization: Bearer <sessão>
```

O cliente `scout21-shared.ts` lê só `enabled`, `historyEnabled` e `provider`. O laboratório também devolve `userId`, `userName`, `role`, `userType`, `equipeCount`, `youtubeScoutEnabled`, `videoCount` e `lastMatch`. Ver `exemplos/web-assistant-status.json`.

Histórico:

```http
GET /api/web-assistant/history?teamId=22222222-2222-4222-8222-222222222222&after=0
```

Ver `exemplos/web-assistant-history.json`. Com `pending` no `seq` 2, `after` volta `1`.

Pergunta:

```http
POST /api/web-assistant/chat/stream
Content-Type: application/json

{"teamId":"22222222-2222-4222-8222-222222222222","messageId":"app_msg_20261123_001","messages":[{"role":"user","content":"Adapte o treino de 20 minutos para pressão alta."}]}
```

```
data: {"choices":[{"delta":{"content":"..."}}]}

data: [DONE]
```

Memória tática: `GET /api/teams/22222222-2222-4222-8222-222222222222/tactical-memory`. O arquivo `exemplos/tactical-memory.json` é proposta do aplicativo (`{success, data:{jogos, treinos}}`), pendente de confirmação. O Codex não publicou o JSON real.

## Variáveis de ambiente necessárias, sem valores secretos

Aplicativo / BFF (nomes já usados ou previstos; sem valores):

- `DATABASE_URL` — o preview aponta ao mesmo Postgres da produção; esta etapa não escreve nele
- `JWT_SECRET`
- `FRONTEND_URL`
- `TRIAL_DURATION_DAYS`

Não usar para o assistente novo:

- `HERMES_WEB_API_URL`
- `HERMES_WEB_API_KEY`
- `HERMES_WEB_MODEL`
- `ASSISTANT_SERVICE_TOKEN`

Codex / homologação (nomes; valores ficam só no ambiente isolado, nunca neste documento):

- URL interna do serviço unificado (não pública)
- Credencial da sessão Codex do laboratório
- Segredo do webhook simulador

Nenhum segredo, token, senha ou connection string entra neste arquivo.

## Instruções de testes

Nesta etapa: lint do OpenAPI e conferência dos exemplos. Sem tela.

```bash
npx --yes @redocly/cli lint docs/contrato-app-codex/openapi.yaml
```

Quando o simulador existir, ele deve implementar `scout21-shared.ts`:

1. `status` devolve `provider=codex` sem Hermes.
2. `history(0)` lista turnos `wa` e `app` em `seq` crescente.
3. `ask` com o mesmo `messageId` não duplica turno.
4. Stream termina com `[DONE]`.
5. Sem sessão, 401. Equipe alheia, recusa.
6. Codex simulado indisponível: `unavailable`; history continua.
7. `tactical-memory` não cria `programacoes`. O corpo `{success, data:{jogos, treinos}}` no simulador é proposta do aplicativo até o Codex publicar o JSON real.
8. Troca de `teamId` não mistura turnos.

Não chamar Codex real, GPT pago, Hermes, Meta, e-mail real ou Stripe. Não repetir `retest.sh` da VPS a partir deste repositório (consome franquia e depende daquela máquina).

Ensaio já feito pelo Codex (referência, não reexecutado aqui): memória 910 ms, app direto 519 ms, gol Itajaí 1:28:39, duas chamadas reais, 18.538 tokens.

## Procedimento de integração

1. Coordenador revisa este documento e o SHA. Sem avançar fase antes disso.
2. Copiar o contrato de `scout21-shared.ts` para o adaptador do app. Simulador fiel.
3. BFF: `status`, `history`, `chat/stream` deixam de chamar Hermes e passam a falar com o simulador ou com o serviço isolado, só por configuração.
4. Tela do Assistente lê history como fonte da verdade. Sem implementar nesta etapa.
5. Homologação isolada. Site publicado não aponta ao laboratório.
6. Extensões pendentes só depois de o Codex disponibilizar o que a seção de pendências pede.
7. SQL de `scout21_dialog_v6` só se o Bruno rodar o expand revisável. Sem `schema.sql` de `conta_hml`.

## Procedimento de rollback

- Documentação: reverter o commit desta reconciliação na branch de teste. Sem force-push.
- BFF futuro: voltar `web-assistant` ao comportamento anterior da branch, sem reativar Hermes como contingência de IA; histórico local antigo permanece intocado.
- SQL, se um dia aplicado pelo Bruno: `sql/scout21_dialog_v6_rollback.sql`. Não mexe em `jogos` nem `clockSnapshot`.
- Não desligar Hermes na VPS. Não apagar serviço compartilhado.

## PENDÊNCIAS PARA A FRENTE DO CODEX

Cada item diz o que o serviço da VPS precisa disponibilizar e qual funcionalidade do app depende disso.

1. **URL de homologação alcançável pelo BFF, fora do site publicado.** O serviço isolado precisa de um endpoint de homologação que o backend do app consiga chamar, sem URL pública de produção. Sem isso, o Assistente do dashboard não troca o Hermes pelo Codex.

2. **Manter `GET /api/web-assistant/status` com `enabled`, `historyEnabled` e `provider=codex`.** O botão e o selo do Assistente dependem desses três campos, que o cliente `scout21-shared.ts` lê. O laboratório também devolve `userId`, `userName`, `role`, `userType`, `equipeCount`, `youtubeScoutEnabled`, `videoCount` e `lastMatch`; esses extras permanecem. `enabled` precisa seguir a saúde do Codex, não credencial Hermes.

3. **Manter `GET /api/web-assistant/history?teamId&after` com `items`, `after`, `hasMore` e turnos `seq/source/question/answer/state/game_id/created`.** O histórico da tela, a retomada após refresh e a mescla WhatsApp↔app dependem disso.

4. **Manter `POST /api/web-assistant/chat/stream` com `teamId`, `messageId`, SSE e `[DONE]`.** O envio de pergunta no app depende dessa rota e da idempotência de `messageId`. `Denied` (mesmo id com outro texto ou outra equipe) hoje devolve HTTP 403 no laboratório.

5. **Publicar o corpo real de `GET /api/teams/:id/tactical-memory`.** A entrega do Codex não trouxe o JSON de resposta. `{success, data:{jogos, treinos}}` é só proposta do aplicativo. A recuperação de treino no app (`RETOMAR TREINO`) e o contexto de jogos no Assistente dependem desse corpo. A rota não deve gravar agenda.

6. **Persistência `scout21_dialog_v6` com `UNIQUE(owner_id, source, external_id)` no ambiente que o BFF for usar.** Sem essa tabela (ou equivalente com a mesma unicidade), repetir `messageId` duplica turno e a conversa WhatsApp/app deixa de ser a mesma.

7. **Disponibilizar o contrato de `scout21-shared.ts` estável (mesmos paths, campos e SSE).** O adaptador e o simulador do app dependem desse cliente; mudança silenciosa quebra a tela.

8. **Canal WhatsApp de homologação gravando `source=wa` na mesma conversa da equipe.** A continuidade "começar no WhatsApp e abrir o app" depende desses turnos aparecerem no `history`. Sem envio Meta real nesta etapa.

9. **Vínculo, `createCoach`, magic link 15 min, código de e-mail e `SAIR` acessíveis ao fluxo do app.** Landing, login por link e Configurações (vínculo/desvínculo) dependem disso. A API HTTP interna ainda não está na entrega das quatro rotas.

10. **Análise de vídeo: estados, `GET` de andamento e evidência com tempo de vídeo distinto do relógio.** A tela de revisão, Dados do Jogo e o acompanhamento após refresh dependem disso. Hoje a rota de chat recusa vídeo, anexo e URL.

11. **Eventos com `PostMatchAction` (passe, falta, cartão, finalização) além de `LanceTipo`.** Scout Coletivo, Individual, Ranking e a revisão dependem de o lance oficial caber sem forçar troca/desarme/disputa/gol.

12. **Revisão e publicação: confirmar duas vezes sem duplicar `jogos` nem evento; não sobrescrever coleta manual; não mexer em `clockSnapshot`.** Aprovar análise e ver indicadores oficiais depende disso.

13. **Relatório e PDF protegido, com `null` para dado não medido.** Download do PDF e Relatório Gerencial dependem desse acesso autenticado.

14. **Treino além da memória tática: versão, adaptação (ex. pressão alta) e pedido de agenda só com confirmação.** Adaptar no app, salvar e só então oferecer a Agenda depende disso. `SALVAR TREINO` já não agenda; falta o restante do objeto treino.

15. **Seleção de equipe quando houver várias, conferida no servidor.** Abrir a conversa e a memória certas depende disso. O cliente atual exige `teamId` já escolhido.

16. **Testes de atleta e perfis além do treinador com equipe própria.** Portal do atleta e comissão adicional dependem dessa autorização.

17. **Monitoramento durável, retentativa e entrega assíncrona antes de piloto.** Estados `pending` longos e reconexão da tela dependem disso. O processo de ensaio não é serviço contínuo.

18. **Política de retenção do histórico.** Configurações e LGPD do app dependem de prazo e exclusão definidos pelo serviço.

19. **Saúde e indisponibilidade sem fallback pago.** A UI de "indisponível / tentar de novo" e a consulta de placar sem IA dependem de `unavailable` estável e de `enabled=false` quando o Codex cair.

20. **Não aplicar `schema.sql` de `conta_hml` no banco do app.** Qualquer tabela no Postgres compartilhado de preview/produção depende de SQL revisável com rollback, rodado pelo Bruno. O app não aplica schema nesta etapa.
