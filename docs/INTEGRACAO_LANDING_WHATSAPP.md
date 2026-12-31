# Integração da landing comercial `/whatsapp`

Documento para a frente do Codex e para o aplicativo. A landing está no preview da branch `cursor/integracao-ciclo-25-12-9cba`. O envio real pelo WhatsApp permanece desligado. Nenhum teste abre conversa real nem envia mensagem.

## Rota

- Página pública: `/whatsapp`
- Shell: `PublicApp` (mesmo boot de `/`, `/login`, `/blog`)
- SEO: caminho conhecido, canonical `/whatsapp`, indexável
- Sitemap: a URL `/whatsapp` entra no `sitemap.xml` gerado no build
- A landing principal `/`, o login, a coleta, o timer, o pós-jogo e a UX do grupo 1 não mudam de fluxo

Arquivos principais:

- `21Scoutpro/utils/whatsappLanding.ts` — módulo centralizado
- `21Scoutpro/components/whatsappLanding/WhatsAppLandingPage.tsx`
- `backend/src/routes/whatsappLanding.routes.ts`
- `backend/src/services/whatsappLandingStatus.ts`
- `backend/src/app.ts` — monta `/api/whatsapp-landing`

## Função do link

`buildWhatsAppLandingHref()` monta `https://wa.me/<número>?text=<mensagem codificada>` somente quando **todas** estas condições valem:

1. o servidor devolve `authorized: true`
2. o servidor devolve `linkEnabled: true`
3. o estado resolvido é `testing` ou `active`
4. não há override visual (`estado_visual`)

No padrão atual o retorno é `null`. O botão registra `scout_whatsapp_cta_click` e mostra a demonstração. Não abre o WhatsApp.

Controle visual, query string e `estado_visual` **não** substituem autorização no servidor.

## Identificador

`[SCOUT21-INICIO-V1]`

Vai no corpo da mensagem inicial. O atendimento usa esse marcador para reconhecer a origem da landing.

## Mensagem

```
Olá! Quero experimentar o Scout21 e analisar um jogo de futsal.

[SCOUT21-INICIO-V1]
```

Número previsto: `554185354337`

Se a URL trouxer UTM, o módulo acrescenta **uma linha** depois do identificador, com as chaves juntas por `&`, neste formato:

```
utm_source=instagram&utm_medium=social&utm_campaign=lancamento&utm_content=hero&utm_term=futsal
```

Só entram as chaves presentes. A ordem é `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`.

Codificação: `encodeURIComponent` (quebra de linha vira `%0A`).

## Ativação

Estados: `disabled`, `demo`, `testing`, `active`, `maintenance`.

Padrão: `demo`, link real desligado, `authorized: false`.

`GET /api/whatsapp-landing/status` lê só ambiente, sem Prisma:

| Variável | Efeito |
|---|---|
| `WHATSAPP_LANDING_STATE` | `disabled` \| `demo` \| `testing` \| `active` \| `maintenance`. Ausente = `demo` |
| `WHATSAPP_LANDING_SERVER_AUTH` | `1` autoriza `testing`/`active`. Sem isso, esses estados voltam para `demo` |
| `WHATSAPP_LANDING_LINK_ENABLED` | `1` permite o link, e só com autorização + `testing`/`active` |
| `WHATSAPP_LANDING_ENVIRONMENT` | rótulo de ambiente. Padrão `demo` |
| `WHATSAPP_LANDING_NUMBER` | número. Padrão `554185354337` |
| `WHATSAPP_LANDING_IDENTIFIER` | marcador. Padrão `[SCOUT21-INICIO-V1]` |

`testing` só vale com autorização validada no servidor.

A rota já está no código deste SHA: `GET /api/whatsapp-landing/status` e `GET /api/whatsapp-landing/conversation-confirmation`, montadas em `backend/src/app.ts`. Se o GET falhar (rede ou preview ainda sem este SHA no ar), o frontend assume o padrão `demo` e mantém o link desligado.

## Eventos

GA4 já existente (`G-JDLX263HXT` / `VITE_GA4_ID`), com Consent Mode v2. Os eventos desta landing só disparam depois de `scout21_consent_v1=granted`.

| Evento | Quando |
|---|---|
| `scout_whatsapp_landing_view` | visita a `/whatsapp` com consentimento |
| `scout_whatsapp_demo_interaction` | pergunta preparada da demonstração |
| `scout_whatsapp_pdf_preview` | abertura da prévia do relatório |
| `scout_whatsapp_cta_click` | clique no botão de WhatsApp |
| `scout_whatsapp_conversation_started` | **somente** com confirmação do backend (`confirmed: true`) |
| `scout_whatsapp_signup_completed` | cadastro atribuído a esta landing; pendente de vínculo no servidor |
| `scout_whatsapp_app_conversion` | conversão no aplicativo depois do atendimento; pendente |

Clique **não** é conversa iniciada. O clique dispara só `scout_whatsapp_cta_click`.

## UTMs

Lidas da query e guardadas em `sessionStorage` (`scout21_whatsapp_landing_utm_v1`):

- `utm_source`
- `utm_medium`
- `utm_campaign`
- `utm_content`
- `utm_term`

Entram nos eventos GA4 desta landing e, quando o link real estiver autorizado, na mensagem.

## Necessidades do backend

Já entregue neste recorte, sem banco, e já montado em `backend/src/app.ts`:

- `GET /api/whatsapp-landing/status`
- `GET /api/whatsapp-landing/conversation-confirmation` → sempre `{ confirmed: false, conversation_started: false, reason: "backend_confirmation_unavailable" }`

Ainda falta, na frente do Codex / canal WhatsApp:

- receber a mensagem com `[SCOUT21-INICIO-V1]`
- persistir o início da conversa
- expor confirmação consultável pelo app
- ligar cadastro e conversão

Nada disso foi ligado a webhook, OpenWA, VPS ou banco.

## Contrato de confirmação

O frontend chama `GET /api/whatsapp-landing/conversation-confirmation`.

Resposta atual:

```json
{
  "success": true,
  "data": {
    "confirmed": false,
    "reason": "backend_confirmation_unavailable",
    "conversation_started": false
  }
}
```

Contrato futuro esperado, sem implementar agora:

```json
{
  "success": true,
  "data": {
    "confirmed": true,
    "conversation_id": "id-estavel",
    "identifier": "[SCOUT21-INICIO-V1]",
    "conversation_started": true
  }
}
```

`scout_whatsapp_conversation_started` no GA4 só pode sair depois de `confirmed: true`.

Não editar `docs/contrato-app-codex/` neste passo. O contrato do app/Codex continua no documento daquela frente.

## Cadastro

O atendimento conduz ao cadastro. A landing não tem formulário longo. O cadastro público continua em `/criar-conta`. Esta página não cria conta e não escreve no banco.

## Conversão

Funil previsto:

1. `scout_whatsapp_landing_view`
2. `scout_whatsapp_cta_click`
3. `scout_whatsapp_conversation_started` (backend)
4. `scout_whatsapp_signup_completed` (cadastro)
5. `scout_whatsapp_app_conversion` (uso no aplicativo)

Os passos 3 e 5 dependem da confirmação e do vínculo no servidor.

## Pendências

- Autorizar `testing`/`active` só quando o Bruno pedir, com as variáveis de ambiente no servidor
- Ligar o link real só depois dessa autorização
- Confirmação de conversa no backend do canal
- `scout_whatsapp_signup_completed` atribuído à origem `/whatsapp` com UTM no cadastro
- `scout_whatsapp_app_conversion` depois do primeiro uso autenticado
- Decisão comercial de prazo, preço, franquia e demais condições — a FAQ usa “as condições aparecem no atendimento” e marca “aguardando decisão comercial”
- Se o GET de `/api/whatsapp-landing` falhar, o frontend permanece em `demo` e o link real continua desligado

## Prévia visual

Exemplo experimental anonimizado: Time A 0 × 3 Time B. Time A é o time analisado. Finalizações 35–19, escanteios 5–2, faltas mínimas 3–8, gols 0–3. A página não usa nome de clube, cidade, competição ou pessoa.

O lance em vídeo aparece num quadro neutro, com o texto “lance em vídeo, horário 1:28:39”. Sem link, sem embed e sem crédito externo.

A seção do exemplo traz resumo com 0 × 3, 35 finalizações e 7 de 17 defesas no trecho final; linha do tempo dos gols com horário e placar; tabela por equipe e por tempo; desfecho das 35 finalizações e a distribuição 08:07–45:18, 53:11–1:34:20 e goleiro-linha em 1:23:16; demais análises; plano de treino com o exercício e o que medir; os 10 lances da reunião e a nota de metodologia. NI aparece como “não identificado”. Em 390 e 768 a tabela vira cartão, para “não identificado” caber inteiro. As partes ficam em abas.

Identidade: fundo preto, destaque `#00f0ff`, tipografia da landing atual.

Prints pedidos: 390, 768, 1024 e 1280.

## Testes

```bash
cd 21Scoutpro && npx vitest run utils/whatsappLanding.test.ts utils/seo.test.ts utils/authMagicLink.test.ts
cd backend && node --import tsx --test test/whatsappLandingStatus.test.ts
```

Regressão da landing principal: abrir `/` e conferir headline, CTA de teste e login. Abrir `/login`. Abrir `/whatsapp` e conferir que o CTA não navega para `wa.me`.

Emulador: Playwright Chromium (Chrome instalado na VM), viewports 390×844, 768×1024, 1024×768 e 1280×800.

Nenhum teste envia mensagem real.
