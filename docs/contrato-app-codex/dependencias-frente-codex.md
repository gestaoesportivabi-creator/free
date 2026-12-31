# Dependências da frente do Codex

Lista para compartilhar com a frente do Codex. O aplicativo só avança nas telas depois da revisão de `INTEGRACAO-CODEX.md`.

Contrato: `scout21.app-codex.v1`  
Documento: `docs/contrato-app-codex/openapi.yaml`  
Integração: `docs/contrato-app-codex/INTEGRACAO-CODEX.md`  
Branch lida: `cursor/integracao-ciclo-25-12-9cba` @ `562f10fa95ef63a754e194c639c13f5044a93686`

Já implementado pelo Codex, reaproveitar sem reinventar: `GET /api/web-assistant/status`, `GET /api/web-assistant/history?teamId&after`, `POST /api/web-assistant/chat/stream`, `GET /api/teams/:id/tactical-memory`, `scout21_dialog_v6`, `scout21-shared.ts`. O JSON de `tactical-memory` não foi publicado; `{success, data:{jogos, treinos}}` é proposta do aplicativo. `status` no laboratório traz campos extras além dos três que o cliente lê. `chat/stream` `Denied` devolve 403. Auth dessas rotas: sessão JWT, sem HMAC. Os itens `/v1` abaixo são extensão pendente.

Nada desta lista autoriza escrita no Postgres do preview/produção, merge, deploy, Stripe, Meta real, WhatsApp real, e-mail real, Hermes, Codex pago ou GPT pago. Homologação isolada e simulador.

## 1. Serviço HTTP do contrato

Extensão v1 pendente. O Codex já entregou as rotas de compatibilidade do app. O que segue em `/v1` só entra quando o Codex disponibilizar:

1. `GET /v1/saude` com `contrato`, `versao_servico`, `modo` (`simulador` \| `integrado`), `disponivel`, `hermes: false`, `fila`.
2. `GET /v1/identidade`.
3. Conversas: listar, abrir, obter, atualizar/encerrar.
4. Mensagens: listar paginado, enviar com `client_message_id`.
5. Retomada: `GET /v1/conversas/{id}/eventos?depois_de=` e SSE com `Last-Event-ID`.
6. Análises: listar, criar, obter, recuperar falha, confirmar revisão.
7. Eventos da análise: listar e revisar.
8. Relatório e PDF protegido.
9. Treinos: listar, salvar, obter, atualizar, pedir agenda.
10. Vínculo: `GET` e `DELETE /v1/vinculos/whatsapp` (`SAIR`).

O simulador precisa devolver os mesmos schemas, erros e estados. `GET /v1/saude.modo` distingue simulado de integrado.

## 2. Autenticação entre serviços

11. Token de serviço próprio desta frente, distinto de `ASSISTANT_SERVICE_TOKEN` / `X-Assistant-Token`.
12. HMAC `X-Scout21-Signature` sobre `{timestamp}.{method}.{path}.{sha256(body)}`.
13. `X-Scout21-Contract: scout21.app-codex.v1`, `X-Scout21-Timestamp` (desvio ≤ 300 s), `X-Request-Id`, `X-Scout21-User-Id`.
14. Recusar pedido sem contrato ou com versão desconhecida (`contrato_incompativel`).
15. Não expor token, URL interna da VPS nem credencial de IA ao navegador ou ao WhatsApp.

## 3. Identidade, cadastro e vínculo

16. Persistência `wa_identities` (`phone` PK varchar 20, `user_id` único, `verified_at`, `consent_at`).
17. Persistência `wa_signup_sessions` (`phone` PK, `step`, `payload` JSON, `expires` 10 min).
18. Persistência `wa_receipts` (`id` = wamid, `received`) para ignorar webhook repetido.
19. Cadastro novo chama `createCoach` (ou `POST /api/internal/codex/v1/createCoach` quando o aplicativo publicar essa rota): `users` role `ESSENCIAL` + `tecnicos` + `equipes` + `scout_subscriptions` `trialing`. Nesta branch o efeito web ainda está inline em `POST /api/auth/register`.
20. Conta existente: código de e-mail de 6 dígitos; não chama `createCoach`; não reseta `plan` nem `trial_ends_at`.
21. Várias equipes: conversa só segue depois de `equipe_ativa_id` escolhida e conferida no servidor do aplicativo.
22. Magic link: `email_auth_tokens.purpose = magic_link`, TTL 15 min, uso único, consumo em `POST /api/auth/magic-link/verify`. O link abre a tarefa, não uma home genérica.
23. `SAIR`: remove o vínculo do telefone; não apaga `users`, jogos, treinos salvos nem conversa da conta.
24. Unificar o webhook desta branch (`GET/POST /api/whatsapp/webhook`, hoje em memória) com `wa_identities` / `wa_receipts`. Um ponto de entrada.
25. Opt-in `wa-experiencia-7d-1` e prazo de 7 dias / 3 clipes / 60 s permanecem separados dos 30 dias de `scout_subscriptions`.
26. Material recebido antes do cadastro fica rascunho (`analise.rascunho_pre_cadastro = true`) e é recuperado depois da identificação, sem reenviar o vídeo.
27. `users.email_verified_at` preenchido após o código de e-mail do fluxo WhatsApp.

## 4. Conversa compartilhada e IA

28. Histórico oficial no servidor, estável entre WhatsApp e aplicativo. Sem teto de 80 mensagens no navegador como fonte da verdade.
29. Codex é o único gerador de resposta de IA. Sem Hermes, sem Qwen, sem modelo local, sem fallback para API paga.
30. Consulta direta ao banco do Scout 21 continua quando a IA estiver indisponível. A mensagem marca `fonte_resposta`: `banco` ou `ia`.
31. Mensagem enviada pelo aplicativo entra na mesma conversa. Sync não dispara WhatsApp sozinho. Envio externo exige consentimento e regra do canal.
32. Encerrar o assunto preserva treino salvo e registro oficial. Troca de conta ou equipe corta o contexto anterior.
33. `seq` monotônico, ordem estável, mensagem fora de ordem reposicionada pelo `seq`.
34. Franquia, fila cheia, atraso e indisponibilidade devolvem os códigos do contrato (`franquia_esgotada`, `fila_cheia`, `servico_indisponivel`) com `recuperavel` e `trace_id`.
35. Sem cobrança automática. Sem Stripe neste serviço.

## 5. Vídeo, análise, evento, PDF

36. Receber vídeo ou link, enfileirar, processar, identificar lances, guardar evidência.
37. Estados da análise: `recebido` → `fila` → `processando` → `revisao` → `aprovado` → `concluido`, ou `falhou` com `falha.recuperavel`.
38. Recarregar a página recupera o estado por `GET /v1/analises/{id}`.
39. Evento com `equipe_id`, `jogador_id` opcional, `periodo` (`1T` \| `2T`), `tempo_video_s` distinto de `relogio_jogo`, evidência e `revisao` (`pendente` \| `aceito` \| `rejeitado`). Lance da revisão WhatsApp usa `tipo` (`troca` \| `desarme` \| `disputa` \| `gol`). Lance oficial usa `post_match_action` (`PostMatchAction`: passe, falta, cartão, finalização e o restante). O schema exige um dos dois.
40. Entrega do detector compatível com `scout21.detector.v1`. Passe ausente ou `null` não é zero. Posse só quando medida.
41. Casar atleta por `jogadores.numero_camisa`. Sem número, fica pendente. Sem inferência por rosto.
42. Confirmar revisão duas vezes não duplica partida nem evento. O aplicativo publica no oficial; o Codex não escreve `jogos` por conta própria nesta fronteira.
43. Coleta manual existente: não sobrescrever. Devolver conflito para decisão humana.
44. Não alterar `clockSnapshot`. Não recriar colunas `possession_seconds_*`. Posse publicada, quando houver, vai para `jogos.lineup`.
45. PDF na identidade Scout 21, acesso protegido, URL de vida curta. Dado não revisado não entra em ranking nem total oficial.
46. YouTube e Instagram continuam fora da porta de vídeo do MVP, como o webhook atual já recusa.

## 6. Consultas oficiais que o Codex precisa ler no aplicativo

O Codex não autoriza sozinho. Lê, com token de serviço, o que o aplicativo expor:

47. Identidade e tenant (`users`, `tecnicos`/`clubes`, `equipes`, `scout_subscriptions`).
48. Elenco mínimo (`jogadores.id`, `nome`, `apelido`, `numero_camisa`).
49. Jogos (`jogos.id`, `equipe_id`, `adversario`, `data`, placar, `video_url`, `status`, `collection_phase`, se há coleta manual).
50. Agenda só depois de confirmação humana; gravação em `programacoes` / `programacoes_dias` é do aplicativo.

Enquanto as rotas `/api/internal/codex/v1/*` não existirem no backend, o simulador do aplicativo pode servi-las em processo local. O Codex não consulta o Postgres de produção.

## 7. Treino

51. Proposta com objetivo, `duracao_min`, `participantes`, `blocos`, `criterios`, `lance_origem_id`, `versao`.
52. Salvar não cria compromisso. `situacao_agendamento = salvo` e `programacao_id = null`.
53. Adaptação (ex.: pressão alta) preserva duração, participantes e objetivo quando o técnico pedir isso.
54. Inclusão na agenda só com `confirmar: true`, data, equipe e horário.

## 8. Testes de integração que o Codex entrega com o serviço

55. Suíte contra o simulador e, quando houver, contra a homologação isolada, cobrindo: conta nova, conta existente, várias equipes, `SAIR`, magic link expirado, wamid repetido, `Idempotency-Key` repetida, mensagem fora de ordem, `depois_de`/`Last-Event-ID`, revisão dupla, coleta manual prévia, franquia, fila cheia, vídeo inacessível, falha recuperável, PDF sem permissão, segunda conta sem acesso.
56. Cenário Concórdia × Itajaí: conversa no WhatsApp, treino de 20 min / 8 pessoas, mesma conversa no contrato, adaptação, versão atualizada, treino salvo, análise em revisão.
57. Relatório de teste separa chamada simulada de chamada integrada. Esta frente do aplicativo não trata simulador como integração real.

## 9. Hermes e VPS

58. Inventário das dependências do Hermes na VPS que o Scout 21 ainda usa (assistente web, Assistant API, Telegram).
59. Retirada, só em homologação, das dependências do Hermes que forem exclusivas do Scout 21. Sem apagar serviço compartilhado, contêiner, volume, segredo ou histórico.
60. O que ficar fora do aplicativo volta documentado para esta lista, com dono e risco.

## 10. O que o aplicativo não espera do Codex

- Telas do dashboard, landing, revisão visual, gráficos do Scout Coletivo.
- Publicação oficial em `jogos` / `post_match_event_log` / `lineup` / `programacoes`.
- Migração Prisma ou SQL no banco compartilhado de preview/produção.
- Substituição silenciosa de preço, franquia ou duração de teste.

## Critério para o aplicativo sair do simulador

A conversa do Assistente usa o simulador fiel a `scout21-shared.ts` e às quatro rotas já implementadas. A troca pelo serviço real só ocorre quando essas rotas estiverem alcançáveis em homologação isolada, sem URL pública do laboratório, e o Bruno autorizar. Análise, evento, relatório, treino além da memória tática e revisão continuam extensão v1 pendente até o Codex disponibilizar os itens 1–15, 36–46 e 51–54.
