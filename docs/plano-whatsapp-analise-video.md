# Plano — Scout 21 no WhatsApp: vídeo entra, scout e PDF saem

**Pedido:** Bruno, 05/12/2026.
**Status:** só plano. Este documento não implementa, não altera schema, ambiente, Vercel nem Supabase, e não autoriza gasto.
**Onde mora o produto:** repositório `gestaoesportivabi-creator/free`. App no domínio público do Scout 21. API Express + Prisma. Banco Supabase `mymuvraqtnoqtuzoimj` (PostgreSQL).
**Quem roda SQL e quem liga provedor pago:** o Bruno, depois. Bot não escreve em produção.

Nada neste arquivo compra número, GPU, Redis, storage extra ou mensagem da Meta. Itens que gastam dinheiro estão marcados **[GASTA DINHEIRO]**. Sem um “sim” explícito do Bruno, esses itens ficam desligados.

---

## Resumo executivo

O técnico manda um clipe ou um link. Um worker de visão (fora da Vercel) estima posse, troca de posse e lances. O resultado volta de dois jeitos: um resumão em PDF no WhatsApp e, depois de revisão humana, os mesmos números que o app já mostra no scout do jogo.

A demo que o Bruno descreveu (RT-DETRv2 r50vd + ByteTrack, posse pelo jogador mais próximo da bola por pelo menos 5 frames, troca de posse pela cor da camisa) serve de ponto de partida. Ela não está nesta máquina: `/workspace` é o próprio repositório, e não há `/workspace/scout21-ads/` nem `/workspace/kaggle/`. Os números abaixo (0,7 fps na CPU, 87 s para 14 s, 53 IDs para cerca de 10 jogadores, passes ainda não validados) são os que o Bruno passou, não uma nova medição.

Três decisões seguram o resto:

1. **Canal.** API oficial da Meta (Cloud API) num número novo, só do robô. O (48) 99148-6176 continua sendo o WhatsApp humano da landing (`wa.me/5548991486176`). A bridge Baileys na VPS `vps.intersomos.com.br` não vira produto.
2. **O que a visão pode afirmar.** No primeiro entregável, posse e tempo de bola são estimativa, com revisão. Passe não entra no scout nem no PDF até passar num conjunto etiquetado. Gol não é publicado sozinho.
3. **Onde os números do app moram.** A posse do Scout 21 hoje vive no JSON `jogos.lineup` (`possessionSecondsWith` / `possessionSecondsWithout`). As colunas SQL de posse foram criadas e depois removidas de propósito (`014` e `015`). A fita rica do jogo é `jogos.post_match_event_log`. A visão grava numa área de revisão e só copia para esses campos quando o técnico aceita, e nunca por cima de uma coleta humana já feita. Não mexe em `clockSnapshot`.

Custo de GPU de um jogo de 40 min, no cenário recomendado (amostrar ~8 fps numa L4 serverless), fica na casa de **US$ 0,30 a US$ 2** por jogo, antes de retrabalho. O preço sugerido ao clube é **R$ 49 por jogo publicado** (teto 40 min) ou **R$ 149/mês com 4 jogos**. A margem contra a GPU é folgada. O que come a margem é revisão feita por gente da Scout, não a placa. O robô não cobra.

São dois prazos, e os dois se anunciam. O site e a página legal da conta continuam com **30 dias** (`TRIAL_DURATION_DAYS`, padrão 30). A análise pelo WhatsApp tem uma experiência grátis de **7 dias**, contada do primeiro opt-in naquele telefone, guardada em `whatsapp_vinculos.experiencia_ate`. Não mexe em `scout_subscriptions`. Nesses 7 dias a cota sugerida é **3 clipes de até 60 segundos**, com teto de GPU de **US$ 2 por telefone**. No dia 8 o robô oferece R$ 49 por jogo ou R$ 149 por mês e não cobra.

---

## O que já existe e o plano reaproveita

Leitura do schema em `backend/prisma/schema.prisma` e das migrations até `028`. Nada disso foi alterado.

| Peça | Onde está | Uso neste plano |
| --- | --- | --- |
| Conta e trial | `users`, `scout_subscriptions`. Trial padrão 30 dias, plano `PERFORMANCE` durante o teste. Papel (`roles`) não é o plano. | WhatsApp só vincula um telefone a um `users.id`. Não cria um segundo tipo de conta. |
| Prazo de 7 dias no código | `EMAIL_VERIFICATION_GRACE_DAYS` vale 7. É o prazo para confirmar e-mail, não um produto. | Não reaproveitar essa variável. Os 7 dias da análise nascem em `whatsapp_vinculos.experiencia_ate`. |
| Telegram | `users.telegram_chat_id`, `users.telegram_coach_chat_id`, `telegram_sessions`, `coach_assistant_audit`. Vínculo por comando, sessão em JSON. | O desenho de sessão e de auditoria serve de modelo. A senha não viaja no chat (o Telegram pede senha; o WhatsApp não vai pedir). |
| Jogo | `jogos`: adversário, placar, `video_url`, `lineup` (JSON), `post_match_event_log` (JSON), `status`, `collection_phase`. | `video_url` aponta para o arquivo guardado. O scout oficial continua sendo o JSON e as tabelas de estatística. |
| Posse | Segundos no `lineup`. Leitura em `21Scoutpro/utils/possessionStats.ts`. Colunas `possession_seconds_*` foram removidas em `backend/migrations/015_remove_possession_seconds.sql`. | Publicar posse = escrever o JSON do lineup, não recriar a coluna. |
| Estatísticas | `jogos_estatisticas_equipe` e `jogos_estatisticas_jogador`: gols, assistências, passes certos/errados/transição, desarmes (com bola, sem bola, contra-ataque), chutes no gol e pra fora, cartões, minutos. | Só preencher o que a visão sustenta e o técnico aceitou. Passe fica zerado até a validação. |
| Eventos finos | `jogos_eventos` (`tipo_evento` com 10 caracteres, minuto, segundo, `jogador_id` obrigatório). Usado no controle de tempo, não como fita do scout coletivo. | Não enfiar o vocabulário novo da visão aqui. A fita do dashboard é `post_match_event_log`. |
| Ações que o app entende | `PostMatchAction` em `21Scoutpro/types.ts`: `goal`, `shotOn`, `shotOff`, `shotPost`, `tackleWithBall`, `tackleWithoutBall`, `tackleCounter`, `passCorrect`, `passWrong`, `save`, `card`, zona `AT_ESQ` / `AT_DIR` / `DF_ESQ` / `DF_DIR`, período `1T` / `2T`. | O publicador traduz o evento de visão para esse vocabulário. Campo novo não entra no MVP. |
| Elenco | `jogadores.numero_camisa`, `funcao_em_quadra`, `equipes.categoria`. | Número da camisa é a ponte entre o track e o atleta. Categoria indica menor de idade. |
| PDF atual | `21Scoutpro/utils/exportScoutPdf.ts` (jsPDF no navegador). Cores da marca já têm ciano `#00f0ff`. Fundo de produto `#09090b` e fontes Montserrat itálico + DM Sans estão em `21Scoutpro/index.css`. O jsPDF não embute essas fontes. | O PDF do WhatsApp nasce no servidor, em HTML/CSS, não nesse jsPDF. |
| WhatsApp hoje | Só link humano. Landing e o PDF citam (48) 99148-6176. Não há webhook, fila nem armazenamento de vídeo de partida. | O número de suporte não vira o número do robô. |
| Vídeo de adversário | `adversario_videos` guarda URL (YouTube etc.) para o técnico assistir. Não baixa nem analisa. | Análise de vídeo do próprio jogo é outra tabela. Não sobrecarregar `adversario_videos`. |
| Fila, Redis, Supabase Storage, GPU | Não existem neste repositório. | Entram como desenho, não como dependência instalada. |

Regra herdada do produto, que este plano mantém: não retrabalhar a restauração de `clockSnapshot`. A análise de vídeo não escreve relógio de coleta ao vivo.

---

## Demo de visão (referência, não reexecutada)

Pastas pedidas como referência, `/workspace/scout21-ads/` e `/workspace/kaggle/`, **não estão na máquina** deste plano. O que segue é a descrição do Bruno, tratada como linha de base.

| Item | Linha de base |
| --- | --- |
| Detector | RT-DETRv2, variante r50vd. Licença Apache-2.0 no repositório público do modelo. Serve para uso comercial, com atribuição e aviso de licença. |
| Rastreador | ByteTrack (MIT). Uso comercial permitido, mantendo o aviso de copyright. |
| Posse | Jogador cujo centro está mais perto da bola por pelo menos 5 frames seguidos. |
| Troca de posse, desarme, disputa | Mudança do jogador que “segura” a bola e mudança da cor da camisa. |
| Tempo de bola | Soma dos trechos de posse. |
| Saída visual da demo | Render Python + ffmpeg do vídeo anotado. |
| Velocidade medida | CPU, cerca de 0,7 quadro por segundo de relógio. 14 s de vídeo levaram 87 s (cerca de 6 vezes mais lento que o tempo real). |
| Falha conhecida | Identidade fragmentada: 53 IDs para cerca de 10 jogadores. |
| O que ainda não vale | Passe. Não foi validado. |

Consequência direta: um jogo de 40 min nessa CPU leva várias horas e ainda assim entrega IDs quebrados. O produto precisa de GPU e de uma etapa que junte IDs antes de falar em “jogador”. O vídeo anotado inteiro não é o entregável do WhatsApp. O entregável é número + PDF. O render completo fica como opção interna da Coleta, para depurar.

Kaggle entra só como bancada da Coleta para repetir essa medição e o fine-tune. Não atende webhook, não tem SLA e não é lugar de vídeo de menor.

---

## Fluxo alvo

```mermaid
flowchart LR
  tecnico[Tecnico no WhatsApp]
  meta[Cloud API Meta]
  api[API Express na Vercel]
  db[(Supabase Postgres)]
  bucket[Supabase Storage]
  worker[Worker GPU sob demanda]
  app[App Scout 21]

  tecnico -->|arquivo ou link| meta
  meta -->|webhook| api
  api --> db
  api -->|dispara job| worker
  worker -->|baixa e guarda| bucket
  worker -->|eventos em revisao| db
  worker -->|PDF| bucket
  api -->|PDF e status| meta
  meta --> tecnico
  tecnico -->|abre o link| app
  app -->|aceita ou corrige| api
  api -->|so entao| db
```

A Vercel só autentica o webhook, grava a intenção e responde 200. Download grande, yt-dlp, modelo e PDF rodam no worker. A Vercel não tem GPU e o tempo de função não cobre um jogo.

---

## 1. Canal WhatsApp

### Decisão recomendada

Cloud API oficial da Meta, número **novo**, dedicado ao robô de análise.

O (48) 99148-6176 permanece no celular (ou no app Business) como atendimento humano. A landing, o rodapé e o PDF de scout já apontam para `https://wa.me/5548991486176`. Tirar esse número do aparelho para registrá-lo na API derruba o suporte que o site oferece hoje.

A bridge Baileys-like em `vps.intersomos.com.br` fica de fora do produto. Pode continuar existindo como ferramenta interna do Bruno, sem processar vídeo de cliente e sem ser o caminho de cadastro.

### Alternativa

Registrar o próprio 99148-6176 na Cloud API e usar a coexistência do app WhatsApp Business com a API, se o painel da Meta mostrar essa opção para este número e para o Brasil. Confirmar no gerenciador antes de qualquer migração. Se a coexistência não aparecer, migrar o número desconecta o aparelho. Aí o suporte humano precisa de outro número, e todos os `wa.me` do site têm que mudar no mesmo dia. Isso é decisão do Bruno, não deste plano.

Bridge Baileys como canal definitivo: não. Cliente não oficial perde sessão, não tem modelo aprovado, não tem janela contratual e a Meta bloqueia o número. O número bloqueado seria justamente o que está impresso no produto.

### Janela de 24 horas, modelos e opt-in

Regra da plataforma (documentação de preços da Meta, vigência da tabela em 1º de outubro de 2026): a Meta cobra mensagem **entregue** da empresa para a pessoa. Mensagem da pessoa para a empresa não é cobrada. Fora de uma janela de atendimento, a empresa só fala por modelo aprovado. A janela abre e reinicia quando a pessoa manda mensagem, e dura 24 horas.

Desenho que cabe nisso:

- A pessoa começa. O botão do site abre `wa.me` com texto pronto (“Quero analisar um jogo”). Isso é opt-in de fato: ela escreveu primeiro.
- Dentro da janela, o robô manda texto, botão e o PDF à vontade. São mensagens de serviço.
- Modelo de utilidade só entra se a análise terminar **depois** que a janela fechou (fila longa, técnico sumiu). Texto sugerido, a submeter na Meta: “Sua análise do Scout 21 está pronta.” com botão de URL para o app. Categoria: utilidade, não marketing.
- A oferta do dia 8, quando a janela de 24 horas ainda está aberta, sai como mensagem de serviço, com os preços e sem link de pagamento. Janela fechada: a mesma frase espera a próxima mensagem da pessoa. Disparar a oferta no dia 8 para quem não escreveu é modelo de marketing (cerca de R$ 0,32 por entrega) e só entra se o Bruno aprovar esse gasto.

### Limites de mídia

Limites publicados da Cloud API, que mandam no desenho do MVP:

| Tipo | Teto prático |
| --- | --- |
| Vídeo enviado como vídeo | 16 MB na saída. Na entrada, arquivo acima de 100 MB gera erro 131052. O cliente WhatsApp ainda comprime vídeo. |
| Documento (PDF ou vídeo enviado como documento) | 100 MB. |
| PDF de volta | Cabe folgado em 100 MB. O resumão deve ficar abaixo de 8 MB para abrir rápido no celular. |

Um jogo de 40 min em 720p passa de 100 MB. **Pelo WhatsApp, arquivo serve para clipe. Jogo inteiro entra por link ou por upload numa página nossa.** Dizer isso na primeira resposta do robô evita o técnico mandar um arquivo que a Meta recusa em silêncio.

### Custo por conversa **[GASTA DINHEIRO]**

A cobrança não é mais “por conversa de 24 h”. É por mensagem entregue. Para o Brasil, resumos da tabela em reais (vigência 1º/10/2026, lidos em fontes que espelham o cartão da Meta em novembro de 2026) trazem:

| Categoria | Por mensagem entregue |
| --- | --- |
| Serviço, dentro da janela, depois da franquia | R$ 0,0350 |
| Utilidade (modelo) | R$ 0,0350 |
| Autenticação | R$ 0,0350 |
| Marketing | R$ 0,3217 |

Franquia: 1.000 mensagens de serviço grátis por mês, por número, sem acumular. Desconto de volume de utilidade só a partir de centenas de milhares de mensagens. Não é o nosso caso.

Uma análise típica, com a pessoa escrevendo de novo se precisar, gasta 4 a 8 mensagens de serviço (confirmação, “recebi”, “analisando”, PDF, link). Isso é menos de R$ 0,30 quando a franquia estoura. O custo do canal é irrelevante perto da GPU. O risco caro é modelo de marketing e número bloqueado por spam.

Conferir o cartão oficial em reais no Gerenciador antes de orçar. A página de preços da Meta confirma o modelo (por mensagem, franquia de serviço, Brasil em BRL desde julho de 2026). O valor em reais usado aqui é o da tabela espelhada, não um print do painel do Bruno.

### Onboarding pelo chat

A conta continua sendo e-mail + senha no app. O telefone é um vínculo, no mesmo espírito do `telegram_coach_chat_id`, sem copiar o comando que pede senha.

Passos, todos dentro da janela:

1. Boas-vindas com o texto de opt-in da seção abaixo: o que o robô faz, os 7 dias, a cota, o preço depois, e que o suporte humano segue no 99148-6176. O sim desse texto grava `opted_in_at` e `experiencia_ate` (opt-in mais 7 dias). O relógio não espera a conta do app existir.
2. “Já tenho conta” ou “Quero criar”.
3. A pessoa informa o e-mail. O backend manda um link mágico (o fluxo `magic_link` de `email_auth_tokens` já existe). Ela abre no navegador, entra, e o telefone gruda no usuário. Senha não é digitada no WhatsApp. Grudar a conta não move `experiencia_ate`.
4. Conta nova usa o mesmo `POST /api/auth/register` do site: teste de 30 dias da conta, plano do teste, e-mail para verificar. Sem mudar `TRIAL_DURATION_DAYS` nem `trial_ends_at`.
5. Antes do primeiro vídeo, um sim/não de imagem de atleta, inclusive menor. Sem esse sim, o job nem é criado. Pode estar no mesmo opt-in do passo 1.
6. Aí sim: “Manda um clipe de até 60 segundos como documento.” Jogo de 40 minutos não entra nos 7 dias.

Sessão multi-passo no mesmo formato de `telegram_sessions`: telefone, passo, payload JSON. Várias mensagens seguidas não podem disparar dois cadastros.

### Experiência de 7 dias no WhatsApp

Decisão do Bruno em 05/12/2026, 16:56: os 7 dias são a experiência grátis da análise no WhatsApp. A conta do app continua com 30 dias no site, no e-mail e na página legal. São relógios diferentes.

**Como conta.** O primeiro opt-in do telefone grava `opted_in_at` e `experiencia_ate = opted_in_at + 7 dias`. Nova mensagem, nova conta no site ou novo vínculo de e-mail não zera nem estende essa data. `EMAIL_VERIFICATION_GRACE_DAYS` (também 7) não é este prazo e não é lido aqui.

**Cota sugerida, dentro dos 7 dias.** O que acabar primeiro encerra a parte grátis:

| Limite | Valor | Por quê |
| --- | --- | --- |
| Análises que chegam a `pronto` | 3 | Dá para repetir se o primeiro PDF sair fraco. Job que falha não consome a cota. |
| Duração de cada vídeo | 60 segundos | Clipe, não jogo. Cabe no teto de mídia do WhatsApp. |
| GPU por telefone | US$ 2 | Três clipes no cenário caro (partida fria, porta ingênua) ficam perto de US$ 1,50. O teto segura um loop. Um jogo de 40 min, sozinho, pode passar disso e por isso fica de fora. |

Jogo completo, Drive de partida inteira e upload longo não rodam na experiência. A pessoa pode criar a conta de 30 dias no mesmo fluxo. Isso não libera o quarto clipe nem um jogo de 40 min.

**Dia 8, e também o instante em que a cota estoura antes do dia 8.** O robô recusa o job novo e manda a oferta, sem cobrar, sem Pix, sem checkout e sem preencher `provider*` em `scout_subscriptions`:

> Seus 7 dias de análise grátis no WhatsApp terminaram (ou a cota de 3 clipes acabou). Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no (48) 99148-6176.

Se a janela de 24 horas estiver aberta, isso é mensagem de serviço. Se estiver fechada, a mesma frase é a resposta na próxima mensagem da pessoa. Aviso ativo no dia 8, com a janela fechada, é modelo de marketing e só sai com o Bruno aceitando o custo.

**Texto de opt-in (versão `wa-experiencia-7d-1`).** Entra na primeira mensagem do robô e, antes de ir ao ar, num parágrafo próprio da política. Não substitui o parágrafo dos 30 dias da conta.

> A análise de vídeo pelo WhatsApp do Scout 21 é grátis por 7 dias, contados deste sim. Nesses 7 dias você pode enviar até 3 clipes, de no máximo 60 segundos cada. Não inclui jogo completo. No 8º dia, ou ao acabar os 3 clipes, a análise deixa de ser grátis: R$ 49 por jogo de até 40 minutos, ou R$ 149 por mês com 4 jogos. Este chat não pede cartão e não cobra. Se você criar conta no site, o teste do aplicativo continua sendo de 30 dias, outro prazo, outro serviço. Ao continuar, você confirma que tem autorização para enviar a imagem destes atletas, inclusive menores.

**Modelagem mínima.** Coluna `whatsapp_vinculos.experiencia_ate`. O telefone pode existir antes do `user_id`, porque o opt-in acontece no chat. A cota não precisa de coluna própria: conta-se `video_analises` com o mesmo `phone_e164`, status `pronto` e `created_at < experiencia_ate`, e soma-se o custo de GPU estimado no JSON `metricas` até US$ 2. Nada em `scout_subscriptions`.

**Alternativa de cota.** Um único clipe de até 3 minutos em vez de três de 60 segundos. Mostra melhor a posse e custa uma partida fria só. Pior para quem quer tentar de novo quando o PDF vier ruim. A sugestão fica nos 3 clipes curtos.

Quem faz: Backend grava `experiencia_ate` e recusa job fora da cota. Marketing publica o texto acima no chat e o parágrafo na política, sem alterar os 30 dias da landing. App não troca o “30 dias” da conta.

---

## 2. Ingestão

### Decisão recomendada

Três portas, nesta ordem de preferência:

1. **Clipe pelo WhatsApp**, como documento, até 100 MB. Na experiência de 7 dias o teto é 60 segundos, e no máximo 3 clipes por telefone. O webhook só valida a assinatura `X-Hub-Signature-256`, grava o job e chama o worker. O worker baixa a mídia da Meta na hora. A URL de mídia da Cloud API expira em poucos minutos. Esperar a fila para baixar perde o arquivo.
2. **Upload pela página do app**, link assinado do Supabase Storage, para qualquer coisa maior que um clipe. O WhatsApp manda o link da página (“subir o jogo”), a pessoa sobe o arquivo no navegador, o job segue igual. É a porta do jogo de 40 min. Não depende de yt-dlp nem do limite da Meta.
3. **Link do Google Drive** compartilhado como “qualquer pessoa com o link”. O worker baixa pela API do Drive (arquivo do próprio técnico). Cabe em jogo inteiro e o técnico é o dono do arquivo.

YouTube e Instagram **não entram no MVP**.

Fila: tabela `video_analises` com `SELECT … FOR UPDATE SKIP LOCKED`. O webhook dispara um HTTP para o worker (Modal). Não há Redis no MVP.

Status que o técnico vê no WhatsApp, no máximo quatro mensagens de serviço: recebido, analisando, pronto (com PDF), ou falhou (com o que fazer). Estado fino (`baixando`, `na_fila`, `revisao`) fica na tabela e numa página do app, para não queimar mensagem.

Teto de duração: 90 s no MVP, 40 min na v1, rejeitar acima de 50 min com uma frase clara. ffprobe no worker antes de ligar a GPU. Arquivo sem trilha de vídeo, ou com menos de 5 segundos, para na hora.

Um job por vez por conta. Segundo envio enquanto o primeiro roda recebe “ainda estou no anterior”.

### Alternativa

Fila BullMQ + Redis (Upstash ou Redis na VPS). Faz sentido quando houver retry com atraso, várias GPUs e mais de um tipo de job. **[GASTA DINHEIRO]** mesmo no plano mínimo do Upstash. Não comprar para o MVP: a tabela com `SKIP LOCKED` já dá retry, desde que o worker grave `tentativa` e `erro`.

YouTube via yt-dlp: o técnico cola o link de um vídeo que ele mesmo publicou (não listado). Funciona na prática e é o que a demo mental sugere. Os termos do YouTube proíbem baixar fora da API oficial. Um produto que depende disso pode quebrar num dia e ainda expõe a Scout. Se o Bruno aceitar o risco mesmo assim, fica atrás de um interruptor, com frase obrigatória “este vídeo é meu ou eu tenho autorização de quem filmou”, log dessa frase, e corte imediato se o download passar a falhar. Não é a recomendação.

Instagram: pior. Exige sessão, quebra sempre e o termo é hostil a download. Responder pedindo o arquivo ou o Drive.

Guardar o vídeo no disco da VPS em vez de Supabase Storage: some quando a VPS reinicia e mistura com a bridge. Não.

### Storage **[GASTA DINHEIRO se passar da franquia]**

Bucket privado `match-videos` no mesmo projeto Supabase, sem URL pública. O backend usa a service role. O navegador só vê URL assinada, curta, para o upload e para abrir o PDF.

O que guardar:

- Original, pelo prazo de retenção (seção 8).
- Alguns frames dos lances (JPEG), não o vídeo reencodado inteiro.
- PDF.

Caminho: `{user_id}/{analise_id}/original.mp4`. Apagar a conta apaga o prefixo.

Não usar o bucket para treinar modelo, a menos que a pessoa marque um segundo consentimento, separado.

---

## 3. Pipeline de visão

### Decisão recomendada

Manter o par da demo (RT-DETRv2 r50vd + ByteTrack) e colocar três freios em volta dele antes de qualquer número ir para o scout.

Estágios, nesta ordem:

1. **Sonda.** Duração, fps, resolução. Amostrar 8 quadros por segundo. Futsal não precisa de 30 fps para posse com regra de 5 frames. 8 fps deixam a regra de 5 frames em cerca de 0,6 s, perto do espírito da demo.
2. **Detecção.** Jogador e bola. A bola de futsal é pequena e some em câmera de celular. Se a bola falhar, a posse não é inventada: o trecho fica “sem bola visível” e sai do percentual, em vez de ser atribuído ao jogador errado.
3. **Rastreamento.** ByteTrack, sabendo que ele parte identidade. A demo mostrou 53 IDs para ~10 jogadores. Esses IDs não são jogadores.
4. **Juntar identidade.** Cor da camisa (recorte do tronco, dois grupos) mais, quando der, número (OCR). Dois tracks da mesma cor que se encostam no tempo e no espaço viram um só. Meta de produto: no máximo um ID estável por atleta em quadra mais o goleiro, não dezenas.
5. **Times.** O técnico diz qual cor é a dele. Sem essa frase, os dois times ficam “time A” e “time B” e nada é publicado no scout.
6. **Posse e tempo de bola.** A regra da demo: jogador mais próximo da bola por pelo menos 5 frames amostrados. Troca com mudança de cor vira candidato a perda, recuperação ou desarme. O PDF chama isso de “posse estimada”.
7. **Eventos que podem virar sugestão na v1.** Finalização (bola indo à meta, ainda frágil sem homografia), desarme candidato, gol candidato. Tudo com confiança e frame.
8. **O que não sai do laboratório.** Passe, assistência, passe errado, progressão. A demo não validou. O app tem esses campos (`passes_corretos`, `passes_errados`, `passes_errados_transicao`) e eles ficam intocados.
9. **Homografia da quadra.** Fora do MVP. Quadra de futsal (referência de trabalho 40 m × 20 m, conferir a medida da categoria antes de desenhar o mapa) só vira mapa na v2, e só quando as linhas fecham com confiança. Sem isso, o PDF não desenha um mapa falso.
10. **Revisão humana** antes de escrever em `jogos`. Sempre, inclusive quando a confiança estiver alta, para gol e placar.

### Precisão esperada (honesta)

Não há número novo medido aqui. A expectativa, à luz da demo e do tipo de vídeo de futsal amador:

| Sinal | Clipe curto, câmera parada, camisas contrastantes | Jogo de celular, câmera seguindo a bola, camisa parecida |
| --- | --- | --- |
| Jogador detectado | Utilizável | Utilizável, com buraco quando a câmera corta |
| Bola | Instável | Fraca. A posse herda essa fraqueza |
| ID estável sem re-ID | Não. A demo já quebrou (53 IDs) | Não |
| ID com cor + número | Meta da v1, não promessa do MVP | Só com revisão |
| Posse / tempo de bola | Estimativa, erro grosso de 15 a 25 pontos percentuais não seria surpresa | Pior. Mostrar como estimativa ou omitir |
| Desarme | Candidato, muitos falsos | Não publicar sozinho |
| Gol e placar | O técnico confirma. A visão no máximo sugere | O técnico informa o placar |
| Passe | Não medido. Não mostrar | Não mostrar |

Critério para um dia mostrar passe como sugestão: num conjunto de pelo menos 3 jogos etiquetados pela Coleta, precisão de 0,8 ou mais. Até lá, o campo nem aparece no PDF. Esse conjunto tem que ser vídeo nosso, com autorização, não vídeo de campeonato baixado da internet.

### Fine-tune e licença

- RT-DETRv2 (Apache-2.0) e ByteTrack (MIT) podem ir para o produto, com os avisos de licença no repositório do worker.
- **SoccerNet não.** O próprio FAQ diz que o vídeo não é para uso comercial. Treinar o modelo que a Scout vende em cima desse vídeo está fora.
- Dataset público de futsal só entra se a licença escrita permitir uso comercial (por exemplo CC BY, com atribuição). O “Futsal Dataset” visto em plataforma de modelos não traz licença clara na página. Sem licença, não treina produção.
- O conjunto que vale é o que a Coleta gravar com consentimento: algumas centenas de frames no primeiro fine-tune (jogador e bola em quadra de futsal, câmera de celular e câmera alta). Isso é v1, não bloqueia o MVP, que usa o peso público da demo e assume o erro da tabela acima.
- Vídeo de cliente não entra em treino por padrão.

OCR de número: PaddleOCR ou equivalente com licença compatível com produto, só no recorte do tronco, só quando o número ocupar pixels suficientes. Número lido cruza com `jogadores.numero_camisa` da equipe escolhida. Sem cruzamento, o atleta fica “camisa N, não cadastrado” e o Elenco completa o cadastro. Não chutar o jogador pelo rosto.

### IDs viram jogadores do app

Ordem:

1. A pessoa escolhe a equipe (as equipes do `users` via técnico ou clube).
2. O robô lista os números já cadastrados. Se `numero_camisa` estiver vazio, avisa que o mapa fica manual. Isso é tarefa do Elenco: número preenchido.
3. A visão devolve tracks estáveis, cor e número quando houver.
4. Casamento automático só com número único naquele elenco. Empate ou número ausente fica pendente na tela de revisão.
5. Evento sem `jogador_id` pode existir na revisão. No `post_match_event_log` do app, ação de atleta nosso exige jogador. Ação do adversário usa o padrão que a coleta já tem (`isOpponentGoal` e equivalentes), sem criar jogador fictício no elenco.

### Alternativa

Trocar o detector por um YOLO com licença que a Scout aceite por escrito (a linha Ultralytics recente mudou de licença; não assumir que “YOLO” é livre). Só vale a troca se, no mesmo clipe da demo, a bola e o jogador ficarem claramente melhores. Até lá, ficar no RT-DETRv2 evita um segundo modelo sem ganho medido.

Comprar SDK de tracking de futebol de campo (tipo os de transmissão): precisão maior, custo e contrato fora do “preço baixo”, e o domínio é grama, não futsal. Não é o caminho do MVP.

Pular a revisão e gravar direto no scout: não. Com 53 IDs, isso suja o elenco e o ranking.

---

## 4. Infra de GPU e custo

Preços de lista consultados em 05/12/2026. GPU em dólar, do site de cada um. Não há câmbio oficial neste plano. Nada abaixo está contratado.

| Opção | Preço de lista que importa | Cabe no Scout? |
| --- | --- | --- |
| **Modal, L4** | US$ 0,000206/s, cerca de US$ 0,74/h, mais CPU e memória. Escala a zero. Volume tem franquia. | **Recomendado.** Python, o pipeline da demo sobe como função, paga segundo rodado. |
| **Modal, A10** | US$ 0,000275/s, cerca de US$ 0,99/h. | Se a L4 não couber o modelo com folga. |
| RunPod serverless, classe 24 GB (L4 / 3090) | US$ 0,75/h. Cobra do start até o worker parar, inclusive uns segundos ocioso. | Alternativa boa se o empacotamento da Modal atrasar. Mesma ordem de custo. |
| Replicate | T4 cerca de US$ 0,81/h. H100 bem mais cara. Deploy com instância mínima cobra parado. | Bom para chamar um modelo pronto. Ruim para orquestrar detecção + track + regra + PDF. |
| Vast.ai | Mais barato na hora, máquina de terceiro, pode cair no meio. | **Não** para vídeo de atleta, ainda mais menor. O arquivo iria para um host desconhecido. |
| GPU própria ou upgrade de VPS | Compra ou mensalidade fixa. | **[GASTA DINHEIRO] e não fecha a conta agora.** Ver break-even abaixo. |
| Kaggle | GPU de sessão, grátis, com limite e termo de competição/pesquisa. | Só a Coleta, para repetir os 0,7 fps e testar fine-tune. Proibido como produção. |

**[GASTA DINHEIRO]** criar conta na Modal ou na RunPod, mesmo com crédito inicial. O Bruno aprova a conta e o teto mensal antes. Sugestão de teto inicial: US$ 50 no mês de prova. O worker recusa job novo se o mês passar do teto.

### Conta por minuto e por jogo de 40 min

A demo na CPU: 14 s de vídeo em 87 s. Um jogo de 40 min (2.400 s) nessa proporção leva cerca de 4 horas de CPU. Não é oferta.

No worker recomendado, não se processa todo quadro. 8 fps ao longo de 40 min são 19.200 quadros.

| Cenário | Tempo de GPU | Custo de GPU, ordem de grandeza |
| --- | --- | --- |
| L4 com export otimizado, ~30 quadros/s de inferência, sem regravar o jogo | cerca de 11 min | cerca de US$ 0,20 a US$ 0,40, com CPU, memória e partida fria |
| Porta direta do Python da demo, ~6 quadros/s, ainda sem render completo | cerca de 50 min | cerca de US$ 0,80 a US$ 1,50 |
| Processar 25 fps e ainda renderizar o vídeo inteiro em ffmpeg, como a demo faz | 1,5 h a 3 h | US$ 2 a US$ 5, e o WhatsApp nem precisa desse arquivo |

Minuto de vídeo de jogo, no cenário recomendado: cerca de US$ 0,01. No cenário “porta ingênua”: cerca de US$ 0,04. Esses números são conta de guardanapo em cima do preço de lista, não uma medição. A primeira tarefa da Coleta na Modal é medir um clipe de 14 s e um de 10 min e substituir esta tabela.

Partida fria: a primeira chamada depois de ocioso pode levar dezenas de segundos e é cobrada. Com poucos jogos por dia, ela pesa mais que o quadro. Por isso o MVP não mantém GPU ligada “por garantia”.

Escala: um worker por job, vários jobs em paralelo até um teto (começar em 2). Acima disso, a tabela fica em `na_fila` e o WhatsApp diz a posição. Não há fila infinita silenciosa.

Break-even de GPU própria: 100 jogos no mês, 0,5 h de L4 cada, são 50 h × US$ 0,74, cerca de US$ 37. Uma placa parada o mês inteiro custa mais que isso e ainda precisa de alguém para cuidar. Só revisitar compra se a Scout passar de várias centenas de jogos por mês e o serverless deixar de ser o menor número. Até lá, não comprar.

Outros gastos que não são GPU:

- Mensagem de WhatsApp: centavos por jogo, seção 1.
- Storage de vídeo: o plano Pro do Supabase inclui uma franquia. Estourar a franquia **[GASTA DINHEIRO]**. Retenção curta (seção 8) existe também por isso.
- Redis: não no MVP.

O VPS atual não substitui a GPU. Ele pode, no máximo, acordar o worker. Não colocar o modelo nele.

---

## 5. Integração com o app

### Decisão recomendada

Tudo no repositório `free`. A API continua Express. O banco continua o Supabase `mymuvraqtnoqtuzoimj`. O worker é outro processo, noutro repositório ou numa pasta `workers/video` que só entra num PR futuro, quando o Bruno mandar implementar. Este PR não cria essa pasta.

Tabelas novas (SQL ilustrativo no final deste arquivo, para o Bruno rodar depois):

- `whatsapp_vinculos` — telefone E.164, usuário (pode nascer nulo, até o link mágico), opt-in, `experiencia_ate`, versão do texto, autorização de menores. O prazo de 7 dias mora aqui, não na assinatura.
- `whatsapp_sessoes` — igual a `telegram_sessions`.
- `video_analises` — o job. Aponta para `users`, `equipes` e, quando já existir, `jogos`. Guarda status, origem, caminho do arquivo, duração, caminho do PDF, métricas em JSON.
- `video_eventos_revisao` — lance sugerido, tempo em ms, tipo, confiança, track, `jogador_id` opcional, decisão `pendente` / `aceito` / `rejeitado`.

Não recriar `possession_seconds_with` em `jogos`.

RLS no mesmo espírito da migration `013`: tabela protegida, acesso pelo backend com `app.equipe_ids`. O papel anônimo do Supabase não lê vídeo. O worker não usa a chave anon. Usa um segredo de callback e a service role fica só na API.

### Endpoints (quando for a hora de implementar)

| Método e caminho | Função |
| --- | --- |
| `GET /api/whatsapp/webhook` | Verificação do desafio da Meta. |
| `POST /api/whatsapp/webhook` | Assinatura, grava sessão e job, dispara o worker, responde 200. |
| `POST /api/video-analises` | O app cria job a partir de upload, mesma tabela. |
| `GET /api/video-analises/:id` | Status, métricas, eventos de revisão. Só a equipe dona. |
| `POST /api/video-analises/:id/eventos/:eventoId` | Aceitar, rejeitar ou trocar o jogador. |
| `POST /api/video-analises/:id/publicar` | A transação que vira scout. |
| `POST /api/internal/video-analises/:id/resultado` | O worker devolve métricas, eventos e o PDF. Cabeçalho com segredo. Não é rota pública. |

Envios novos, só no painel, nunca no git: `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `VIDEO_WORKER_URL`, `VIDEO_WORKER_SECRET`, chave de storage. Este plano não pede para criá-las agora.

### Como o evento vira scout do jogo

Enquanto a decisão é `pendente` ou `rejeitado`, `jogos` não muda.

Publicar, numa transação:

1. Se o jogo ainda não existe, criar `jogos` com adversário e data que o técnico disse no chat, `video_url` do arquivo, `status` coerente com o fluxo atual, `collection_phase` que não finja coleta ao vivo completa.
2. Se o jogo **já tem** `post_match_event_log` com eventos, ou posse já gravada no `lineup`, ou `collection_phase` de coleta feita: **não sobrescrever**. A análise fica ao lado, como leitura. O técnico pode escolher “substituir” num segundo botão, explícito. O conflito de fita que o app já trata (`eventLogConflict`) não pode ser contornado por este publicador.
3. Se o jogo está vazio: escrever `post_match_event_log` só com eventos `aceito`, no formato `PostMatchEvent` que o dashboard já lê (`time` MM:SS, `period` 1T/2T, `action`, `tipo`, `subtipo`, `playerId`, `zone` se a homografia existir).
4. Posse aceita vai para `lineup.possessionSecondsWith` e `lineup.possessionSecondsWithout`, que é de onde `possessionStats.ts` lê. Marcar no mesmo JSON `possessionSource: "video"` para a tela poder dizer “estimada”. Não escrever relógio.
5. Recalcular `jogos_estatisticas_equipe` e `jogos_estatisticas_jogador` a partir dos eventos aceitos, nos campos que já existem. Passe permanece 0. Desarme só entra se o tipo aceito for um dos três que a tabela já tem (`desarmes_com_bola`, `desarmes_sem_bola`, `desarmes_contra_ataque`). Na dúvida, `desarmes_com_bola` e o técnico ajusta o subtipo na revisão.
6. Placar (`gols_pro`, `gols_contra`) só muda se o técnico confirmou. Gol sugerido sem confirmação não mexe no placar.
7. `jogos_eventos` (controle de tempo) não é preenchido pela visão no MVP. Minutos jogados continuam vindo do controle de tempo humano, senão a visão inventa minutagem com ID instável.

Mapa do que a visão pode propor para o que o app já tem:

| Saída da visão | `PostMatchAction` | Entra no MVP | Entra na v1 como sugestão |
| --- | --- | --- | --- |
| Posse contínua | não é evento; vira segundos no `lineup` | PDF, como estimativa | Publicar se aceito |
| Troca de cor com bola | `tackleWithBall` | Não no scout | Sim, pendente |
| Bola à meta e defesa aparente | `shotOn` | Não | Sim, pendente |
| Bola saindo | `shotOff` | Não | Sim, pendente |
| Gol | `goal` | Não | Sim, e o placar só com confirmação |
| Passe | `passCorrect` / `passWrong` | Nunca neste ciclo | Só depois do critério de 0,8 |

### Tela de revisão

Rota nova no app, algo como `/jogos/:id/video`. Lista os candidatos com o frame, o atleta sugerido, a confiança e três ações: aceitar, rejeitar, trocar o atleta. No topo, posse estimada e o placar que o técnico pode editar. Botão “Publicar no scout” só habilita com zero pendência de gol e com a cor do time confirmada.

Quem faz a tela: App. Quem faz a transação de publicar: Backend. Quem decide se o candidato é honesto o bastante para aparecer: Coleta.

O técnico também chega nessa tela pelo link do PDF, já logado (o link carrega um token de e-mail de uso único se a sessão do celular não existir, reusando `magic_link`).

### Alternativa

Gravar a análise só no PDF e não ter tela. Entrega o MVP mais rápido e não cumpre o pedido: o dado tem que estar no app. A tela pode ser mínima na v1, mas o caminho de publicar tem que existir antes de chamar o recurso de “scout automático”.

Banco separado para vídeo: dois lugares para o mesmo jogo, e o dashboard não vê. Não.

---

## 6. PDF

### Decisão recomendada

HTML com o CSS que o produto já usa, impresso por Chromium (Puppeteer ou Playwright) **dentro do worker**, que já está fora da Vercel. A Vercel não deve abrir Chrome a cada jogo.

Visual, igual à landing e ao `index.css`:

- Fundo `#09090b`.
- Destaque `#00f0ff`.
- Título em Montserrat, itálico, peso 800, como `.landing-headline`.
- Texto em DM Sans.
- Rodapé com SCOUT21, o domínio público do produto e (48) 99148-6176, o número humano.

Páginas, curtas, para caber no celular:

1. Capa: equipes, data, placar (o confirmado; se não houver, “placar não confirmado”), selo “estimativa automática”.
2. Posse: dois números, com e sem bola, e a frase “regra: jogador mais próximo da bola”. Se a bola ficou invisível demais, esta página diz “posse não estimada” em vez de um donut mentiroso.
3. Mapa da quadra: só na v2, e só com homografia aceita. No MVP e na v1, não reservar uma página vazia.
4. Atletas em destaque: até cinco, só com eventos aceitos ou, no MVP, só tempo de bola por cor/número quando o ID segurou. Sem ranking de passe.
5. Lances: até oito frames, tempo, tipo, atleta. Cada frame é um JPEG pequeno.
6. Fecho: link e QR para a tela de revisão, e a frase “nada disto substitui o scout da comissão até você publicar no app”.

O PDF de scout coletivo que já existe (`exportScoutPdf.ts`) continua sendo o export do que o humano coletou. Não misturar os dois geradores. Quando a análise for publicada, o PDF velho passa a refletir os números porque ele lê o mesmo scout. Aí são dois arquivos com papéis diferentes: o resumão da visão (WhatsApp) e o relatório do scout (app).

### Alternativa

`@react-pdf/renderer` no processo Node, sem Chrome. Mais leve, pior para fonte customizada, mapa e frame. Serve se o Chromium no worker atrasar o MVP. O visual tem que ser o mesmo: preto `#09090b`, ciano `#00f0ff`, Montserrat itálico, DM Sans. Se a lib não embutir a fonte, o PDF não vai para o técnico.

jsPDF no navegador, como o export atual: a pessoa não está no navegador quando o WhatsApp pede o arquivo. Não serve como gerador do robô.

---

## 7. Preço baixo

O robô não cobra, não manda link de pagamento e não chama Stripe. Os ganchos `provider`, `provider_customer_id` e `provider_subscription_id` em `scout_subscriptions` continuam nulos até o billing de verdade. Este plano não liga pagamento.

### Decisão recomendada

Add-on, separado do plano ESSENCIAL / COMPETICAO / PERFORMANCE e separado do teste de 30 dias da conta. A experiência de 7 dias no WhatsApp inclui até 3 clipes de 60 segundos e no máximo US$ 2 de GPU por telefone. Jogo de 40 min é pago desde o primeiro, mesmo dentro dos 7 dias.

| Oferta | Preço sugerido | O que inclui |
| --- | --- | --- |
| Clipe avulso, até 3 min | R$ 19 | PDF + revisão. Sem publicar passe. |
| Jogo, até 40 min | R$ 49 | PDF + revisão + publicar no scout o que for aceito. |
| Mês do clube | R$ 149 | 4 jogos de até 40 min. O quinto paga avulso. |

Margem contra a GPU, no cenário recomendado (menos de US$ 2 por jogo, WhatsApp em centavos, storage na retenção curta): um jogo a R$ 49 fica com custo variável na casa de poucos reais. Margem bruta acima de 80% **se o técnico revisa sozinho**.

Se alguém da Scout revisar o jogo no lugar do técnico, o custo deixa de ser a GPU e passa a ser a hora da pessoa. Aí R$ 49 não paga. A oferta recomendada deixa a revisão com o técnico, na tela da seção 5. A Scout não promete “a gente confere o scout”.

O que não fazer: embutir jogo ilimitado no plano mensal atual. Um bug de fila reprocessando o mesmo arquivo queima o teto de GPU. Cota dura, por jogo publicado, com o teto de US$ 50 no provedor.

### Alternativa

Cobrar por minuto de vídeo (R$ 2 o minuto, teto R$ 49). Mais justo para clipe, mais difícil de explicar no WhatsApp. Pode ser a frase interna da cota, sem aparecer no anúncio. O anúncio fala em “jogo” e “clipe”, que é como o técnico pensa.

Preço de custo, quase empatado com a GPU: não. O suporte e a revisão comem a diferença, e um preço de R$ 9 ensina o mercado errado. O “baixo” aqui é baixo para um clube de futsal amador, não baixo até zerar a margem.

Quem define o número final: Bruno, com o Marketing. Os valores acima são sugestão de plano, não tabela no ar.

---

## 8. LGPD

Futsal de base é o caso comum. Imagem de atleta, muitas vezes menor, é dado pessoal. Vídeo em massa para identificar quem está com a bola chega perto de dado biométrico mesmo sem um cadastro de rosto. Tratar como dado sensível na prática: mínimo necessário, prazo curto, sem treino de modelo, sem exposição pública.

Papéis: o clube ou o técnico é o controlador do elenco. A Scout 21 é operadora. Antes de produção, um aditivo curto de tratamento (o que se processa, por quanto tempo, suboperadores, como apagar). Isso é texto do Marketing/jurídico, não código deste PR.

### Decisão recomendada

- Base: execução do serviço que a pessoa pediu, mais o consentimento específico para imagem de atleta e, se houver menor, a declaração de que o responsável autorizou. O mesmo texto (`wa-experiencia-7d-1`, seção 1) cita os 7 dias, a cota e o preço do dia 8. Sem esse sim, não há job. A página legal do site mantém os 30 dias da conta e ganha um parágrafo só da análise no WhatsApp, com os mesmos 7 dias, antes de o canal ir ao ar. Este PR não edita essa página.
- A equipe tem `categoria`. Se a categoria indicar base, sub-13, sub-15, sub-17 ou sub-20, o sim de menores é obrigatório e fica em `menores_autorizados_em`. Na dúvida, tratar como menor.
- Identificar por número de camisa, não por rosto. Não criar galeria de rostos. Não mandar o vídeo para treino sem um segundo opt-in, desmarcado por padrão.
- Suboperadores que verão o arquivo: Supabase (banco e storage) e o provedor de GPU (Modal, região a escolher na hora de abrir a conta). Preferir região que o jurídico aceite e escrever isso na política de privacidade antes do primeiro vídeo de cliente. Vast e “GPU de desconhecido” ficam de fora por este motivo.
- WhatsApp (Meta) vê a mensagem e o arquivo que a pessoa envia por lá. O upload pela página evita a Meta como cópia extra do jogo inteiro. Dizer isso quando oferecer as duas portas.
- Retenção do original e dos frames: 30 dias após a análise, depois apaga o objeto. O PDF fica junto do jogo enquanto a conta existir, porque é o relatório que a pessoa pediu. Métricas aceitas e publicadas viram scout do jogo e seguem o prazo da conta, não os 30 dias do vídeo.
- Exclusão: o pedido apaga vínculo de telefone, sessões, jobs, eventos de revisão, objetos do bucket e o PDF. O scout já publicado é dado do jogo. Apagar a conta, no fluxo que a página legal já promete (até 30 dias), leva o scout junto. Operação interna deve mirar 15 dias, dentro dessa promessa.
- Log: não gravar o corpo da conversa. Auditoria no estilo `coach_assistant_audit`: telefone, usuário, endpoint, status, data. Sem o vídeo e sem a senha.
- Acesso: só usuários da equipe, pelo tenant que já existe. Link de PDF assinado e curto. Link vazado expira.

### Alternativa

Guardar o original por uma temporada, para “rever o lance”. Melhor para o produto, pior para menor e para a conta de storage. Só com prazo escrito na política e com botão “apagar o vídeo agora” visível na tela de revisão. Não é o padrão.

Anonimizar a imagem (borrar rosto) antes da GPU: protege mais e derruba o OCR de número se o borrão pegar o tronco. Não fazer no MVP. Se um cliente exigir, é um modo lento e separado, não o default.

---

## 9. Roadmap

Esforço é tamanho de mudança, não calendário. Quem faz o quê usa os times que o Bruno nomeou: App, Backend, Coleta, Elenco, Marketing.

Ninguém liga GPU, número novo ou mensagem paga sem o Bruno. Nenhum passo abaixo autoriza merge para `main` de código de produto. O único merge possível deste ciclo é este documento, se o Bruno quiser.

### MVP — clipe curto vira PDF

Entregável: dentro dos 7 dias e da cota (3 clipes de até 60 segundos, teto de US$ 2 de GPU), o técnico manda um clipe, recebe um PDF no WhatsApp com posse estimada, tempo de bola e frames, e um link de status. Nada é escrito em `jogos`. Passe não aparece. Gol não é detectado como placar. Passou o prazo ou a cota, a resposta é a oferta de R$ 49 ou R$ 149, sem cobrança.

Aceite:

- Número de teste da Cloud API, não o 99148-6176.
- Webhook recusa chamada sem assinatura.
- Clipe da demo (os 14 s, se a Coleta ainda tiver o arquivo) gera PDF em menos de 5 minutos depois da partida fria, com o selo de estimativa.
- O PDF usa fundo `#09090b`, ciano `#00f0ff`, Montserrat itálico e DM Sans.
- Conta nova por esse canal fica com trial de 30 dias da conta, igual ao site. O opt-in do chat grava `experiencia_ate` em 7 dias e a cota de 3 clipes, sem alterar `TRIAL_DURATION_DAYS`.
- Sem o sim de autorização, o clipe é recusado.
- Job duplicado não liga duas GPUs.
- SQL, se o Bruno já tiver rodado, cria as tabelas do final deste arquivo. Se não tiver, o MVP pode guardar o PDF e o status num armazenamento temporário do worker, mas não em produção improvisada. Preferível o Bruno rodar o SQL antes do primeiro clipe de cliente.

Esforço: médio. Backend (webhook, sessão, disparo, storage), Coleta (portar a demo para a Modal e medir), Marketing (texto do opt-in e da primeira mensagem). App só se der tempo de uma página de status. Elenco não bloqueia o PDF do clipe.

Riscos: partida fria estoura a expectativa de “minutos”; bola invisível deixa a posse vazia (o PDF tem que admitir); a Meta recusa arquivo grande (a primeira mensagem avisa o teto).

### v1 — revisão e scout de verdade

Entregável: re-ID por cor, número quando o OCR acertar, tela de revisão, publicar no jogo vazio, link do Drive e upload da página para jogo até 40 min. A experiência de 7 dias segue valendo só para os 3 clipes. Jogo de 40 min depende da oferta (o Bruno marca a conta como paga; o bot não cobra).

Aceite:

- Num jogo vazio, o técnico aceita e rejeita eventos e o scout coletivo mostra a posse no mesmo lugar da coleta ao vivo (`lineup`).
- Num jogo que já tem coleta, publicar não apaga a fita humana.
- IDs mostrados ao técnico são da ordem do tamanho do elenco, não dezenas de tracks crus. Meta de trabalho: o caso da demo (cerca de 10 jogadores) não aparece como 53 pessoas.
- Passe continua fora.
- Placar só com confirmação.
- `clockSnapshot` intocado.
- Elenco com `numero_camisa` preenchido casa o track certo em pelo menos um jogo de prova filmado de propósito.

Esforço: alto. App (tela), Backend (transação de publicar e o cuidado de não clobber), Coleta (juntar tracks, limiar de confiança), Elenco (número e categoria corretos nos times de prova), Marketing (opt-in com os 7 dias e parágrafo da política, landing da conta permanece em 30).

Riscos: publicar cedo demais suja ranking; Drive com arquivo não compartilhado falha (mensagem tem que explicar o compartilhamento); jogo de 40 min no cenário “porta ingênua” custa dólares e passa de meia hora (medir antes de prometer horário no WhatsApp).

### v2 — quadra, passe com prova, preço no app

Entregável: homografia quando a quadra deixar, mapa no PDF, passe só se o conjunto etiquetado passar de 0,8 de precisão, fine-tune com vídeo próprio, oferta de R$ 49 / R$ 149 escrita no app. Pagamento continua sendo um projeto à parte. O bot segue sem cobrar. O técnico que estoura a cota recebe a frase “para outro jogo, fale com a gente no (48) 99148-6176” ou vê o preço no app, o que o Bruno escolher quando o billing existir.

Aceite:

- Mapa só com confiança mínima. Sem linhas, sem mapa.
- Relatório da Coleta, com os 3 jogos etiquetados, anexado à decisão de ligar passe. Sem o relatório, o campo continua oculto.
- Política de privacidade cita Supabase, Meta e o provedor de GPU antes do primeiro cliente que não seja a própria Scout.
- Teto de gasto do provedor continua ligado.

Esforço: alto na Coleta (quadra e passe são o miolo difícil), médio no App e no Backend, médio no Marketing (oferta e texto legal).

Riscos: passe “quase bom” publicado cedo destrói a confiança do scout manual, que hoje é o produto. Homografia em vídeo de celular pode nunca ficar boa. A v2 tem que saber desligar o mapa.

### Quem não faz o quê

- Marketing anuncia os 7 dias no WhatsApp e na política, como experiência da análise. Não muda a landing de 30 dias da conta.
- Elenco não etiqueta vídeo. Isso é Coleta. Elenco cuida de número, categoria e nome.
- App não chama a GPU.
- Backend não escolhe o limiar do modelo.
- Ninguém mexe em produção a partir deste documento.

---

## O que gasta dinheiro (lista única)

Só para o Bruno riscar. Nada disso foi contratado nem deve ser contratado por agente.

| Item | Quando dói | Precisa de sim? |
| --- | --- | --- |
| Conta Meta / Cloud API, número novo | Mensagem de serviço depois de 1.000 no mês, cerca de R$ 0,035. Modelo de utilidade se a janela fechar. Marketing, se alguém anunciar por modelo, cerca de R$ 0,32. | Sim, antes de abrir o app e antes de submeter modelo. |
| Modal ou RunPod | Por segundo de GPU. Teto sugerido US$ 50 no primeiro mês. | Sim, antes de criar a conta. |
| Supabase Storage acima da franquia | Vídeo de jogo retido. A retenção de 30 dias existe para limitar isto. | Sim, se for preciso subir de plano. |
| Redis / Upstash | Só se a alternativa de fila da seção 2 for escolhida. | Sim. Fora do MVP. |
| Número de telefone extra | O chip ou o número virtual do robô. | Sim. Não reutilizar o 99148-6176 sem decidir o suporte. |
| GPU própria, upgrade de VPS, Vast | Fixo ou risco de dados. | Sim, e a recomendação é não. |
| Kaggle | Sem compra. Mesmo assim não é produção. | Não se gasta, e não se usa para cliente. |

---

## Riscos que não cabem numa seção só

- **ID fragmentado.** A demo já mediu. Publicar track cru como jogador é o pior bug possível, porque contamina ranking e minutagem. Por isso o MVP não publica no scout.
- **Passe não validado.** Mostrar passe “porque o modelo achou” compete com o scout que o técnico preenche à mão e perde. Fica de fora até o critério da v2.
- **Dois prazos no mesmo texto.** Sete dias da análise e 30 dias da conta precisam aparecer juntos, com a frase de que são serviços diferentes. O opt-in `wa-experiencia-7d-1` faz isso. O que não se faz é gravar 7 em `trial_ends_at`.
- **Bridge como atalho.** Colocar o Baileys na frente para “já termos o número” queima o 99148-6176.
- **YouTube.** Atalho de ingestão com termo de uso contrário. A porta oficial do jogo longo é upload ou Drive.
- **Fila com bug.** Reprocessar o mesmo arquivo a noite inteira estoura o teto de GPU. Idempotência por hash do arquivo + teto duro no provedor.
- **Menor.** Processar base sem o sim, ou mandar o vídeo para treino, é o risco legal principal. O job nem nasce sem o sim.
- **Clobber da coleta.** Vídeo por cima de um jogo já scoutado apaga o trabalho do cronômetro. A regra é não sobrescrever.
- **Relógio.** Não escrever `clockSnapshot`. A posse da visão entra no JSON do lineup, que é o caminho atual, e só na publicação.

---

## SQL ilustrativo

O Bruno roda isto depois, no projeto `mymuvraqtnoqtuzoimj`, quando mandar implementar. Não faz parte de uma migration aplicada por este PR. Não há arquivo em `backend/migrations/` correspondente. Ajustar nomes se o Prisma, na hora, preferir o mapa em camelCase. O estilo segue `telegram_sessions` e o RLS da migration `013` (`current_equipe_ids_array()` já existe em produção se a 013 foi aplicada).

```sql
-- ILUSTRATIVO. Nao aplicar por agente. Bruno roda manualmente quando aprovar o plano.
-- Nao recria possession_seconds_with / possession_seconds_without (removidas na 015).

CREATE TABLE IF NOT EXISTS whatsapp_vinculos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  phone_e164 text NOT NULL,
  wa_id text,
  opted_in_at timestamptz NOT NULL,
  -- Fim da experiencia gratis da analise. opted_in_at + 7 dias.
  -- Nao prorroga. Nao le scout_subscriptions.trial_ends_at.
  experiencia_ate timestamptz NOT NULL,
  consent_text_version text NOT NULL,
  menores_autorizados_em timestamptz,
  acquisition_source text NOT NULL DEFAULT 'whatsapp',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT whatsapp_vinculos_phone_unique UNIQUE (phone_e164)
);

CREATE INDEX IF NOT EXISTS whatsapp_vinculos_user_idx ON whatsapp_vinculos(user_id);

CREATE TABLE IF NOT EXISTS whatsapp_sessoes (
  phone_e164 text PRIMARY KEY,
  step text NOT NULL DEFAULT 'idle',
  payload jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS video_analises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone_e164 text,
  equipe_id uuid REFERENCES equipes(id) ON DELETE SET NULL,
  jogo_id uuid REFERENCES jogos(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'recebido',
  origem text NOT NULL,
  fonte_url text,
  storage_path text,
  arquivo_sha256 text,
  duracao_seg integer,
  consentimento_menores boolean NOT NULL DEFAULT false,
  pdf_storage_path text,
  metricas jsonb NOT NULL DEFAULT '{}',
  erro text,
  tentativas integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT video_analises_status_check CHECK (
    status IN ('recebido','na_fila','baixando','analisando','revisao','pronto','falhou','expirado')
  ),
  CONSTRAINT video_analises_origem_check CHECK (
    origem IN ('whatsapp_arquivo','upload_app','link_drive','link_youtube')
  )
);

CREATE INDEX IF NOT EXISTS video_analises_user_idx ON video_analises(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS video_analises_equipe_idx ON video_analises(equipe_id);
CREATE INDEX IF NOT EXISTS video_analises_status_idx ON video_analises(status);

CREATE TABLE IF NOT EXISTS video_eventos_revisao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analise_id uuid NOT NULL REFERENCES video_analises(id) ON DELETE CASCADE,
  t_ms integer NOT NULL,
  tipo text NOT NULL,
  confianca numeric(4,3),
  track_id text,
  jogador_id uuid REFERENCES jogadores(id) ON DELETE SET NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  decisao text NOT NULL DEFAULT 'pendente',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT video_eventos_decisao_check CHECK (decisao IN ('pendente','aceito','rejeitado'))
);

CREATE INDEX IF NOT EXISTS video_eventos_analise_idx ON video_eventos_revisao(analise_id);

ALTER TABLE whatsapp_vinculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_sessoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_analises ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_eventos_revisao ENABLE ROW LEVEL SECURITY;

-- Sessao e vinculo: o backend resolve pelo usuario logado.
-- video_analises: mesma ideia de equipe da migration 013.
-- Sem policy para anon. Service role da API continua passando pelo bypass do Supabase.

DROP POLICY IF EXISTS video_analises_equipe ON video_analises;
CREATE POLICY video_analises_equipe ON video_analises
  USING (
    equipe_id IS NOT NULL
    AND equipe_id = ANY (current_equipe_ids_array())
  );

DROP POLICY IF EXISTS video_eventos_equipe ON video_eventos_revisao;
CREATE POLICY video_eventos_equipe ON video_eventos_revisao
  USING (
    EXISTS (
      SELECT 1 FROM video_analises va
      WHERE va.id = analise_id
        AND va.equipe_id = ANY (current_equipe_ids_array())
    )
  );
```

`link_youtube` está no check para não precisar de outra migration se o Bruno ligar o interruptor da seção 2. O MVP não oferece essa origem.

Na hora de implementar, o Prisma ganha os `model` correspondentes e um `@@map`. Isso é outro PR, de código, com o Bruno pedindo.

---

## Fora deste plano

- Implementar webhook, worker, tela ou PDF.
- Abrir conta na Meta, na Modal, na RunPod ou em qualquer cobrador.
- Rodar o SQL acima, gerar client Prisma, ou tocar o projeto Supabase.
- Mudar `TRIAL_DURATION_DAYS`, a landing ou o número do rodapé. O parágrafo dos 7 dias na política é tarefa do Marketing antes do canal ir ao ar, não edição deste PR.
- Merge para `main` de qualquer coisa que não seja documentação, e mesmo esta documentação só entra se o Bruno aprovar o PR.
- Cobrança. O bot não envia Pix, não cria checkout e não marca `provider*` em `scout_subscriptions`.
