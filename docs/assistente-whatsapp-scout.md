# Assistente WhatsApp Scout

**Status:** MVP técnico neste repositório, mais a fatia 1A do webhook. Integra o contrato do detector com a estrutura do assistente. Não faz merge, não faz deploy, não cria schema de banco em produção, não gasta dinheiro, não chama a Graph API da Meta e não pede nem grava token do Kaggle.

O técnico manda o jogo pelo WhatsApp e recebe uma leitura de scout que dá para usar: tabela por jogador, totais, o que é estimativa e o que não foi medido. O mesmo número, depois de revisão, pode entrar no app Scout 21. A análise de vídeo e de áudio roda neste workspace.

O nome de oferta continua **Scout 21 Vídeo**, o do plano de produto. Este documento é o contexto do módulo que começa a construir isso.

Os planos já escritos não são reescritos e não são mergeados neste passo. Este documento descreve a integração num branch novo, a partir da main:

- PR [#38](https://github.com/gestaoesportivabi-creator/free/pull/38), branch `cursor/plano-whatsapp-video-0f0b`: defaults adotados (7 dias, 3 clipes de 60 s, teto US$ 2, oferta no dia 8).
- PR [#39](https://github.com/gestaoesportivabi-creator/free/pull/39), branch `cursor/detector-scout-contrato-e017`: contrato `scout21.detector.v1` e conversor, copiados para este branch.
- PR [#41](https://github.com/gestaoesportivabi-creator/free/pull/41), branch `cursor/assistente-whatsapp-scout-1567`: estrutura `assistente-whatsapp/`, também copiada e ligada ao contrato.

---

## Objetivo

Um assistente de scout dentro do WhatsApp, integrado ao Scout 21, com análise boa de vídeo e de áudio.

Bom, para o técnico, quer dizer uma folha limpa. Rastreio de camisa não aparece como atleta. Posse que não foi calculada não aparece como percentual. Passe que não foi medido não aparece como zero. Corte de vídeo e de áudio não cai no meio de uma fala.

---

## O que entra do PR #38

O plano técnico e o plano de produto seguem valendo para canal, oferta, limite do que a visão pode afirmar e lugar do número no app. O que muda neste começo está nos quatro focos, na persistência e no Kaggle. O SQL ilustrativo, o anúncio e a contratação de GPU ficam naqueles PRs, desligados.

### Canal, prazo e oferta

- Canal do robô: Cloud API oficial da Meta, em número novo. O (48) 99148-6176 continua sendo o suporte humano (`wa.me/5548991486176`). A bridge Baileys da VPS não vira produto.
- Dois prazos. A conta do app segue com 30 dias (`TRIAL_DURATION_DAYS`). A análise pelo WhatsApp tem 7 dias, contados do opt-in do telefone (`whatsapp_vinculos.experiencia_ate`). Um prazo não mexe no outro e não mexe em `scout_subscriptions`.
- Cota da experiência: 3 clipes de até 60 segundos, teto de GPU de US$ 2 por telefone. Jogo de 40 minutos fica fora desses 7 dias.
- Oferta, quando a cota acaba: R$ 49 por jogo de até 40 minutos, ou R$ 149 por mês com 4 jogos. O robô não cobra, não manda Pix e não abre checkout. Quem paga fala com o 99148.
- Promessa: precisão de dados, preço baixo, direto no WhatsApp. Passe fica de fora no começo. Posse, quando existir, é estimativa. O técnico revisa antes de publicar.
- Pelo WhatsApp, arquivo serve para clipe. Jogo inteiro entra por upload na página ou por link do Drive. YouTube e Instagram não são a porta do MVP.
- Antes do primeiro vídeo, o sim do opt-in (`wa-experiencia-7d-1`) inclui autorização de imagem de atleta, inclusive menor. Sem esse sim, não há job.

### O que a visão pode afirmar

O par da demo continua: RT-DETRv2 (variante r50vd, Apache-2.0) e ByteTrack (MIT). Posse é o jogador mais próximo da bola por pelo menos 5 frames. Troca, desarme e disputa, quando um dia forem contados, saem da cor da camisa.

A demo que o plano registrou, e que este começo não reexecuta, é outra corrida: cerca de 0,7 quadro por segundo na CPU, 14 s de vídeo em 87 s, 53 IDs para cerca de 10 jogadores, passe ainda não validado. Esses números não entram na folha do Joinville x Jaraguá.

Regras que o plano já fechou e este módulo mantém:

- ID de rastreio não é jogador. Junta-se identidade (cor e, quando der, número) antes de falar em atleta.
- Se a bola não foi vista, a posse não é inventada.
- Passe, assistência e passe errado não entram no PDF nem no scout até um conjunto etiquetado, de pelo menos 3 jogos com autorização, passar de 0,8 de precisão.
- Gol e placar só mudam com confirmação do técnico.
- O técnico diz qual cor é a do time dele. Sem isso, nada é publicado no scout do app.
- Casamento com o elenco é por `jogadores.numero_camisa` único. Sem número, fica pendente na revisão. Não se chuta atleta pelo rosto.
- Vídeo de cliente não entra em treino por padrão. SoccerNet fica de fora (a licença não é de uso comercial).

### Onde o número mora no app

- A posse do Scout 21 vive no JSON `jogos.lineup` (`possessionSecondsWith` / `possessionSecondsWithout`). As colunas SQL de posse foram removidas de propósito. Publicar posse é escrever esse JSON, com `possessionSource: "video"`, não recriar a coluna.
- A fita do dashboard é `jogos.post_match_event_log`, no vocabulário `PostMatchAction` que o app já tem. A visão não preenche `jogos_eventos` nem o relógio de coleta. `clockSnapshot` não se mexe.
- Enquanto o lance está pendente ou rejeitado, `jogos` não muda. Se o jogo já tem coleta humana, a análise fica ao lado. Não sobrescreve.
- O PDF do WhatsApp é outro arquivo, gerado no worker, com o visual do produto (fundo `#09090b`, destaque `#00f0ff`). O `exportScoutPdf.ts` continua sendo o relatório do que o humano coletou.

O worker pago (Modal, RunPod) que o plano recomenda não está contratado. Este começo não abre conta e não gasta. A GPU prevista daqui para a frente é o Kaggle, na seção própria. O adaptador em `assistente-whatsapp/gpu/` já descreve o cliente Modal L4, a fila, o callback, o teto de US$ 2 e o fallback; a rede permanece recusada.

---

## O que entra do contrato do PR #39

O PR #39 descreve o JSON que o detector entrega e a conversão desse JSON na tabela de scout. Este branch copia esses arquivos a partir da main. Não mergeia o #39 e não reescreve o histórico dele.

Contrato neste branch: `backend/contracts/detector-entrega.v1.schema.json`, versão `scout21.detector.v1`. Conversor: `backend/scripts/detectorScout/converter.ts`.

O que a folha daqui obedece desde já:

- `passes` vazio ou ausente não é zero, não é passe certo e não é passe errado.
- Troca, desarme e disputa já vêm atribuídos pela cor da camisa. Quem converte não reclassifica.
- Posse % só existe quando toda track trouxe `posse_s` e a soma é maior que zero. A conta é a do Scout Coletivo (`Math.round(x * 1000) / 10`).
- `tempo_bola_s` é o tempo em que a bola foi acompanhada. Não substitui a soma das posses.
- Célula vazia no CSV (separador `;`, vírgula decimal) significa não medido.
- `app.estatisticas` fica vazio enquanto o detector não separar passe certo/errado nem o subtipo de desarme que a tabela do app já tem.

A corrida do dia 5 não entregou esse JSON. O campo `contrato_detector.arquivo_entregue` no exemplo está `false`. Quando uma corrida entregar, o arquivo mora ao lado da saída, em `resultados/<id>/detector-entrega.v1.json`. O comando `python3 integrar.py` chama o conversor e grava `integracao.v1.json`. Sem esse arquivo, a tabela por jogador fica vazia de propósito.

A fixture `assistente-whatsapp/exemplos/detector-entrega.fixture.v1.json` é sintética. Serve para o contrato, não é o Joinville x Jaraguá.

Na folha do MVP, passe fica de fora mesmo se o detector mandou contagem. Rastreio não vira atleta: `jogadores` continua lista vazia até a identidade ser reunida. Posse, quando completa, entra como estimativa.

---

## Quatro focos

### 1. Qualidade para o técnico

A saída da corrida do dia 5 não servia para o técnico: era uma pilha de detecção, e nem isso ficava consultável. A folha abaixo é o que se lê agora. Ela sai do arquivo de exemplo, com este comando, a partir de `assistente-whatsapp/`:

```bash
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json
```

O comando imprime a folha abaixo. Joinville x Jaraguá, CPU, sem GPU. O Kaggle não entrou nesta corrida. O corte usado foi 6 trechos de 5 min pelo relógio, e pode cair no meio da fala. A fronteira de fala está proposta e este jogo não foi reprocessado.

O resultado versionado está em `assistente-whatsapp/exemplos/joinville-jaragua.saida.v1.json`. Corridas novas deste workspace vão para `assistente-whatsapp/resultados/<id>/saida.v1.json`.

**Totais**

| Medida | Valor | Tipo |
| --- | --- | --- |
| Detecções | 44 mil | medido |
| Bola nos quadros | 86% | medido |
| Rastreios | 517 | medido |
| Camisa escura | 253 | medido como rastreio |
| Camisa amarela | 144 | medido como rastreio |
| Cor incerta | 120 | medido como rastreio |

**Por jogador**

| Jogador | Número | Time | Posse (s) | Passes | Trocas | Desarmes | Disputas | Confiança |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |  |  |  |

Nenhuma linha de atleta. Os 517 rastreios não foram reunidos em jogador.

**Estimativa.** Nenhuma nesta corrida.

**Não medido.** jogador, numero, time_do_app, posse_s, tempo_bola_s, passes, trocas, desarmes, disputas, gols, placar, fronteira_de_fala.

`44 mil` está gravado como inteiro `44000`, que é o mesmo relato, não uma recontagem. `86%` é bola vista nos quadros, não posse. `253 + 144 + 120 = 517` fecha a conta que já foi dada. Nada além disso foi preenchido.

O CSV usa `;` e deixa a célula vazia no que não foi medido (`--formato csv`). Vazio não vira zero.

O mesmo JSON vira PDF com `python3 pdf_relatorio.py exemplos/joinville-jaragua.saida.v1.json`. O visual é o do produto: logo de `21Scoutpro/public/public-logo.png.png`, fundo `#09090b`, destaque `#00f0ff`. Célula vazia no PDF é dado não medido. O exemplo fica em `assistente-whatsapp/exemplos/joinville-jaragua.relatorio.v1.pdf`.

### 2. Corte limpo

O dia 5 cortou o jogo em 6 trechos de 5 minutos pelo relógio. Um corte em 5:00, 10:00, 15:00 pode partir uma frase do narrador ou do técnico no meio.

A proposta, em `assistente-whatsapp/corte.py`, sem abrir o jogo de novo:

- O alvo continua 5 minutos. É o tamanho desejado do trecho, não a lâmina.
- O corte só cai num silêncio de pelo menos 0,35 s.
- A lâmina entra 0,175 s depois do fim da fala (metade desse mínimo), para não comer o último fonema.
- Se o alvo cai na fala, ou num silêncio mais curto que 0,35 s, o corte anda até o próximo silêncio longo o bastante. O trecho pode passar de 5 minutos.
- Se a fala segue até o fim do arquivo, não há corte.
- Quem chama a função entrega a duração e os intervalos de fala. Um detector de atividade de voz, ou o silêncio da trilha (por exemplo `ffmpeg silencedetect`), produz esses intervalos neste workspace. Isso ainda não rodou no Joinville x Jaraguá: os intervalos dessa partida não estão no repositório, e `corte.jogo_reprocessado` está `false`.

Os testes em `assistente-whatsapp/testes/test_corte.py` usam falas sintéticas. Mostram que o relógio de 5 minutos cairia dentro da fala e que a proposta não cai.

### 3. Integração com o app

O módulo não escreve em Supabase, Prisma nem `jogos`. A ponte, quando a corrida tiver o JSON do detector, é o conversor copiado do PR #39, chamado por `assistente-whatsapp/integrar.py`. Publicar no scout continua sendo o caminho do plano técnico: revisão humana, posse no `lineup` (`possessionSecondsWith` / `possessionSecondsWithout`, `possessionSource: "video"`), sem recriar coluna da migration 015, sem `clockSnapshot` e sem cobrir coleta já feita. `revisao.py` só devolve a proposta; `gravar_banco` permanece falso.

A tela de revisão no app fica em `/dashboard/revisao-whatsapp` (menu **Revisão WhatsApp**, só staff). O técnico vê os lances, edita posse, placar e atleta, confirma a cor do time e só então a proposta é montada. A fixture da tela é sintética. Confirmar não grava banco e não publica dado real.

A tabela por jogador deste módulo usa as mesmas colunas que o técnico precisa ver e que o contrato já nomeia: jogador, número, time, posse, passes, trocas, desarmes, disputas, confiança. Na corrida do dia 5 todas ficam vazias, porque o detector não entregou track com esses campos e nenhum atleta foi identificado.

### 4. Rodar neste workspace

A análise não roda na máquina do Grok, nem na Vercel, nem fica só numa aba de notebook. O comando é local, na pasta `assistente-whatsapp/`, com a biblioteca padrão do Python 3:

```bash
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json
python3 consultar.py exemplos/joinville-jaragua.saida.v1.json --chave bola
python3 integrar.py exemplos/detector-entrega.fixture.v1.json --out /tmp/scout-integracao
python3 -m pip install -r requirements.txt
python3 pdf_relatorio.py exemplos/joinville-jaragua.saida.v1.json --out exemplos/joinville-jaragua.relatorio.v1.pdf
python3 -m unittest discover -s testes -v
```

No backend, o conversor do detector:

```bash
cd backend
node --import tsx --test scripts/detectorScout/converter.test.ts
```

O que roda hoje é a consulta da saída, a proposta de corte, a cota da experiência, a integração do JSON do detector e o webhook mockado da Cloud API. O detector (RT-DETRv2 + ByteTrack) entra nesta mesma pasta quando for a hora. Até o Kaggle estar configurado, a corrida é na CPU daqui, como a do dia 5.

### Webhook e máquina de opt-in (fatia 1A)

Rotas no backend, públicas, sem JWT:

| Método e caminho | Função |
| --- | --- |
| `GET /api/whatsapp/webhook` | Desafio da Meta (`hub.mode`, `hub.verify_token`, `hub.challenge`). |
| `POST /api/whatsapp/webhook` | Exige `X-Hub-Signature-256` (HMAC-SHA256 do corpo bruto com `WHATSAPP_APP_SECRET`). Sem secret, 503. Assinatura inválida, 401. |

A persistência desta fatia é só memória. Não há migration e o SQL ilustrativo do plano #38 continua sem aplicação. O primeiro texto dispara o opt-in `wa-experiencia-7d-1`. O SIM grava `opted_in_at` e `experiencia_ate` (mais 7 dias) e inclui a autorização de imagem, inclusive de menor. Sem esse sim, vídeo não vira job. Três clipes prontos, o dia 8 ou o teto de US$ 2 mandam a oferta de R$ 49 / R$ 149. O bot não cobra. Job que falha não consome clipe. Pedido de humano aponta para o (48) 99148-6176. Se o `display_phone_number` for esse número, o webhook não age como robô.

O cliente da Cloud API é mock: registra a resposta em memória, não baixa mídia e não faz HTTP para a Meta. Secrets só em `.env.example`, vazios.

```bash
cd backend
node --import tsx --test src/services/whatsapp/cota.test.ts src/services/whatsapp/webhook.test.ts
```

---

## Persistência

O gargalo do dia 5: Joinville x Jaraguá foi baixado, cortado em 6 trechos de 5 min, rodou na CPU, sem GPU, e gerou 44 mil detecções (bola em 86% dos quadros, 517 rastreios: 253 escuros, 144 amarelos, 120 incertos). Esses dados não voltavam quando se consultava.

A saída agora tem morada.

| O quê | Onde |
| --- | --- |
| Formato | `assistente-whatsapp/formato/saida.v1.schema.json` (`scout21.assistente.saida.v1`) |
| Exemplo versionado, a corrida do dia 5 | `assistente-whatsapp/exemplos/joinville-jaragua.saida.v1.json` |
| Corrida nova, neste workspace | `assistente-whatsapp/resultados/<id>/saida.v1.json` (fora do git) |
| Entrega do detector, quando existir | `assistente-whatsapp/resultados/<id>/detector-entrega.v1.json` |
| Integração (folha, revisão, proposta) | `assistente-whatsapp/resultados/<id>/integracao.v1.json` |
| Fixture sintética do contrato | `assistente-whatsapp/exemplos/detector-entrega.fixture.v1.json` |

`resultados/` não entra no git porque vídeo e saída grande ficam no workspace. O exemplo entra no git porque foi a corrida cuja saída se perdeu. A consulta lê os dois caminhos com o mesmo script. Se a soma das cores não fechar com os rastreios, o arquivo é recusado: não dá para consultar um número que não fecha.

Gravar é `gravar()` em `saida.py`. Não há tabela nova no banco.

---

## Kaggle, acesso de GPU futuro

O Kaggle é o acesso legítimo de GPU que o Bruno vai passar depois. Não é um desvio. O plano técnico tinha deixado o Kaggle só como bancada e apontava GPU paga (Modal, RunPod) para o produto. Essa GPU paga continua sem contrato. O caminho de GPU deste módulo é o Kaggle, chamado a partir deste workspace.

O que fica de pé da cautela antiga: o Kaggle não atende o webhook do WhatsApp, não tem SLA de produto e não é o lugar onde o resultado mora. A sessão empresta a GPU. O JSON volta para `resultados/` aqui, senão a consulta quebra do mesmo jeito que no dia 5. Vídeo de atleta, ainda mais menor, continua dependendo do opt-in do plano. Não se deixa o arquivo solto numa aba.

Ponto de configuração, sem segredo e sem login: `assistente-whatsapp/.env.example`.

| Variável | Uso |
| --- | --- |
| `KAGGLE_USERNAME` | Conta que empresta a GPU |
| `KAGGLE_KEY` | Chave da API, só no `.env` local |
| `KAGGLE_KERNEL_SLUG` | Kernel `usuario/kernel`, quando existir |

Copia-se o exemplo para `.env` (já ignorado, junto com `kaggle.json`). As três variáveis vazias são o estado de hoje. O código não chama a API, não grava `kaggle.json` e não devolve a chave nem quando ela está preenchida. Com ou sem as variáveis, o acelerador efetivo deste começo é a CPU deste workspace. Login fica para quando o Bruno entregar o acesso.

## Adaptador de GPU (Modal L4), desligado

O cliente em `assistente-whatsapp/gpu/modal_l4.py` monta o pedido L4 e só fala com um transporte injetado. O transporte padrão recusa a rede. Sem `VIDEO_WORKER_URL`, o worker está desligado. Fila em memória: um job por telefone, no máximo dois em paralelo, duplicata por id ou hash não dispara de novo. O callback exige `X-Video-Worker-Secret` e é idempotente. O teto de US$ 2 por telefone reserva o estimado antes do disparo. Se o worker não responde, o fallback marca CPU, não inventa detecção, não consome clipe e não soma gasto. Testes em `testes/test_gpu.py` usam só mock. `python3 gpu_job.py` é dry-run.

Variáveis novas, vazias no `.env.example`: `MODAL_TOKEN_ID`, `MODAL_TOKEN_SECRET`, `VIDEO_WORKER_URL`, `VIDEO_WORKER_SECRET`.

---

## Defaults adotados do PR #38

Estes números estão em `assistente-whatsapp/defaults.py` e são testados. Não alteram `TRIAL_DURATION_DAYS`.

- Experiência grátis de 7 dias no WhatsApp, contada do opt-in (`wa-experiencia-7d-1`).
- 3 clipes de até 60 segundos. Jogo de 40 min fica de fora desses 7 dias.
- Teto de GPU de US$ 2 por telefone.
- No dia 8, ou ao estourar a cota: oferta R$ 49/jogo ou R$ 149/mês. O bot não cobra.
- A conta do app continua 30 dias.
- Número humano (48) 99148-6176 permanece humano. Cloud API em número novo.
- Passe fora do MVP.

A cota em `cota.py` e no backend é só em memória. Não há tabela `whatsapp_vinculos` neste PR: o SQL do plano continua ilustrativo, para o Bruno rodar depois.

## Cobrança do dia 8 (rascunho)

Contrato `scout21.whatsapp.cobranca.v1`. Planos anunciados: R$ 49 por jogo de até 40 min, ou R$ 149 por mês com 4 jogos. Escolinha, clube e liga ficam fora do anúncio. O bot não cobra, não manda Pix e não abre checkout. Stripe live não entra. Quem paga fala com o (48) 99148-6176; o humano marca o direito. A conta do app continua 30 dias e não libera o WhatsApp no dia 8. A experiência WhatsApp continua 7 dias.

Gating em memória: `assistente-whatsapp/cobranca.py` e `backend/src/services/whatsappVideoCobranca.ts`. Tela: `/scout-21-video`. SQL ilustrativo: `assistente-whatsapp/sql/whatsapp-video-cobranca.ilustrativo.sql`. Não está em `backend/migrations/` e não deve ser executado por agente.

## Fora deste MVP

Worker de detecção de verdade, persistência da revisão no banco, migration aplicada, `TRIAL_DURATION_DAYS`, anúncio, cobrança real, download de outra partida, reprocessamento do Joinville x Jaraguá, chamada real à GPU paga, login no Kaggle e chamada real à Cloud API. O gerador de PDF local lê o JSON já gravado; não dispara worker nem gasto. A tela de revisão existe e confirmar não grava banco. A estrutura de cobrança do dia 8 está em rascunho e o checkout responde 503.
