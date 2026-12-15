# Plano de produto — Scout 21 Vídeo

**Pedido:** Bruno, 05/12/2026, 17:02. O plano técnico está aceito. Este arquivo é o plano para oferecer o serviço às pessoas, do anúncio ao uso.
**Status:** só documentação. Não implementa, não gasta, não mexe em produção e não autoriza merge.
**Nome de trabalho:** Scout 21 Vídeo.
**Promessa:** seu time precisa dessa precisão de dados, por um preço baixo, direto no WhatsApp.
**Base técnica:** [plano-whatsapp-analise-video.md](plano-whatsapp-analise-video.md). Preço, cota, opt-in, canal e limites da visão vêm de lá. Onde os dois discordarem, vale o técnico para engenharia e este arquivo para o que se fala com o técnico.

Nada aqui liga anúncio, GPU, número novo ou mensagem paga. Itens com **[GASTA DINHEIRO]** esperam um sim do Bruno.

As semanas abaixo são a ordem do lançamento, contadas a partir do dia em que o Bruno disser para começar. Não são prazo fechado de engenharia.

---

## Resumo para oferecer

O técnico de futsal manda um clipe no WhatsApp. Recebe um PDF com posse estimada, tempo de bola e os lances que dá para sustentar, e um link para o app. Não precisa anotar o jogo inteiro na prancheta para ter um primeiro número.

O que se vende agora:

- 7 dias grátis no WhatsApp, 3 clipes de até 60 segundos, sem cartão.
- Depois, R$ 49 por jogo (até 40 min) ou R$ 149 por mês com 4 jogos.
- O app Scout 21 continua com o teste de 30 dias da conta. É outro produto, anunciado junto, sem misturar os prazos.

O que não se promete no começo: passe, mapa da quadra, gol automático, scout publicado sem o técnico revisar.

---

## 1. Oferta e posicionamento

### Nome

**Scout 21 Vídeo.** No anúncio curto: “Scout 21 no WhatsApp”.

Não criar uma marca paralela. O Instagram já é @scout21.br e o app já é Scout 21. O vídeo é a porta de entrada. O app é onde o número vira elenco, campeonato e decisão da semana.

### Promessa

Frase-mãe, a do Bruno:

> Seu time precisa dessa precisão de dados, por um preço baixo, direto no WhatsApp.

Frase de apoio, para não prometer o que o modelo ainda não faz:

> Manda um clipe. Recebe posse, tempo de bola e os lances num PDF. Você revisa. O scout fica no app.

### Para quem

| Público | O que ele compra | O que não é |
| --- | --- | --- |
| Técnico de futsal amador, sozinho na quadra | Um número do jogo sem ficar o tempo todo no tablet | Um departamento de análise |
| Base e escolinha, várias categorias | O mesmo serviço em mais de uma equipe, com um preço de pacote | Scout profissional de transmissão |
| Clube com comissão pequena | Jogo a jogo, ou o mês, e o app para o resto da semana | Substituição do preparador |
| Liga e federação | Um canal para indicar aos técnicos da competição | Contrato sob medida neste plano |

Quem fica para depois: futebol de campo, handebol, basquete. O site já diz que o produto nasceu no futsal. O anúncio do vídeo fala só de futsal.

### Dores

- O técnico vê o jogo e não tem número para a reunião de segunda.
- Anotar passe, desarme e posse sozinho, ao vivo, compete com o apito.
- Planilha e “olhômetro” não convencem atleta nem dirigente.
- Ferramenta de análise de vídeo profissional custa caro e não fala a língua da escolinha.
- O vídeo já existe no celular, no Drive ou no canal da liga, e ninguém transforma isso em scout.

### Concorrentes e diferencial

| Alternativa | O que ela faz bem | Onde o Scout 21 Vídeo entra |
| --- | --- | --- |
| Hudl, Spiideo, Nacsport e similares | Tagging e vídeo de clube profissional | Preço e canal. O técnico amador não começa por um software de mesa. Começa pelo WhatsApp. |
| Planilha e scout ao vivo no app | Número confiável, porque um humano apertou o botão | Continua sendo o scout oficial quando a comissão coleta. O vídeo não apaga essa coleta. |
| Assistir de novo no YouTube | Todo mundo já faz | Não devolve posse nem PDF. E baixar YouTube não é a porta do produto. |
| “Eu vi o jogo” | Grátis | Não escala para dirigente, atleta e a próxima rodada. |

Diferencial que dá para dizer em voz alta: futsal, preço de um uniforme barato por jogo, resposta no WhatsApp, e o mesmo dado pode ir para o app que o técnico já usa na semana (carga, elenco, campeonato).

Diferencial que ainda não dá para dizer: “a gente marca todos os passes” e “o placar sai sozinho”.

### Prova

A prova de atenção é o vídeo de detecção que o Bruno já tem: jogador e bola marcados no clipe (RT-DETRv2 + ByteTrack, o render da demo). Ele entra nos Reels do @scout21.br com uma legenda fixa na tela:

> Demonstração. Posse estimada. Passe ainda não entra.

A prova de compra, mais tarde, é o PDF de um clipe real de um time do beta, com autorização. Até lá, o anúncio mostra a detecção e o preço, não um ranking de atleta.

A demo, na CPU, fez cerca de 0,7 quadro por segundo e fragmentou identidade (dezenas de IDs para um time de quadra). Por isso o anúncio mostra a marcação e o PDF avisa “estimativa”. O detalhe está no plano técnico, seção da demo.

---

## 2. Preço e pacotes

O robô não cobra, não manda Pix e não abre checkout. Quem quiser pagar fala com o (48) 99148-6176 até existir cobrança no app. O Bruno marca a conta como paga. Isso já está decidido no plano técnico.

### Tabela

| Pacote | Preço | O que a pessoa leva | Para quem |
| --- | --- | --- | --- |
| Experiência | R$ 0 por 7 dias | 3 clipes de até 60 segundos. Teto de GPU de US$ 2 naquele telefone. Sem jogo de 40 min. | Qualquer técnico, um telefone, uma vez |
| Jogo | R$ 49 | 1 jogo de até 40 min. PDF + revisão no app + publicar só o que o técnico aceitar | Quem joga avulso ou quer provar um jogo inteiro |
| Mês do técnico | R$ 149 | 4 jogos de até 40 min. O quinto paga avulso | Time que joga toda semana |
| Escolinha | R$ 399 por mês | Até 3 equipes, 4 jogos cada (12). Equipe extra: R$ 99 no mesmo mês | Escolinha com sub-13, sub-15 e adulto, por exemplo |
| Clube | R$ 149 por equipe, numa conversa só | O mês do técnico, repetido, com um combinado no 99148 | Comissão com mais de uma equipe, sem chegar no pacote de liga |
| Liga | Sem preço de tabela | A liga indica os técnicos. O Bruno fecha o número | Federação, liga municipal, organizador de copa |

A escolinha só deve ser anunciada depois que a Coleta medir um jogo de 40 min de verdade. Se o custo de GPU passar de cerca de US$ 1,50 por jogo no pior caso, o R$ 399 fica apertado e o preço sobe antes da primeira venda. Até essa medição, o anúncio público é só experiência, jogo e mês.

### Upsell para o app

O vídeo não inclui o app. O app não inclui o vídeo.

Depois do primeiro PDF, uma mensagem oferece o teste de 30 dias da conta, sem cartão, para elenco, carga, sono e scout do campeonato. Quem já tem conta recebe o link da revisão, não um segundo teste.

Ordem de valor para o técnico:

1. Clipe grátis, para ver o PDF.
2. Mês de vídeo, se o time joga seguido.
3. App, para a semana entre os jogos.

Não empurrar os três no primeiro oi.

### Unit economics

Conta de guardanapo, não medição. Câmbio não está fixado. GPU em dólar, como no plano técnico: cerca de US$ 0,30 a US$ 2 por jogo de 40 min no cenário recomendado, antes de retrabalho. Clipe de 60 segundos custa bem menos de inferência, mas a partida fria pesa. O teto de US$ 2 por telefone nos 7 dias existe para a experiência não virar prejuízo.

| Conta | Receita | Custo variável típico | Leitura |
| --- | --- | --- | --- |
| 1 telefone na experiência, 3 clipes | R$ 0 | Até US$ 2 de GPU, mais centavos de WhatsApp | Custo de aquisição do produto. Ads entram à parte. |
| 1 jogo a R$ 49 | R$ 49 | GPU na casa de poucos reais se o cenário recomendado se confirmar. WhatsApp, centavos. | Margem folgada se o técnico revisa sozinho. |
| Mês a R$ 149 (4 jogos) | R$ 149 | Quatro vezes o jogo | Ainda folgada no mesmo cenário. É a oferta que se empurra. |
| Escolinha a R$ 399 (até 12 jogos) | R$ 399 | Só fecha com o custo medido | Não vender no escuro. |

O que come a margem não é a placa. É uma pessoa da Scout conferindo o scout no lugar do técnico. O preço não inclui essa conferência. O texto comercial diz “você revisa no app”.

Se 10% de quem recebe um PDF pagar o mês de R$ 149, o custo de GPU da experiência (até US$ 2 por curioso) ainda cabe. Se a conversão for perto de zero, o teto de GPU do mês de prova (US$ 50, no plano técnico) segura a conta. Ads são outra linha, na seção 5.

---

## 3. Jornada

Dois números, de propósito. O robô usa um número novo da Cloud API. O (48) 99148-6176 continua humano: venda, pagamento, reclamação, liga. Anúncio nenhum aponta para o 99148 enquanto o número do robô não existir. Misturar os dois queima o suporte.

```text
anúncio ou indicação
  → clique no WhatsApp do robô
  → opt-in (7 dias, cota, preço, menores)
  → e-mail e conta, se quiser
  → como filmar
  → clipe ou, no pago, link/upload
  → “recebi” / “analisando” / PDF
  → link do app para revisar
  → dia 8, ou cota esgotada: oferta
  → humano no 99148 para pagar
  → mês seguinte e indicação
```

### Roteiro do robô

Textos prontos. O Marketing pode afiar uma palavra. Não pode tirar os 7 dias, os 3 clipes, o preço nem a frase de menores.

**0. Mensagem que a pessoa já traz no clique** (texto do link, ela envia):

> Quero analisar um jogo do meu time.

**1. Opt-in, versão `wa-experiencia-7d-1`.** Igual ao plano técnico.

> A análise de vídeo pelo WhatsApp do Scout 21 é grátis por 7 dias, contados deste sim. Nesses 7 dias você pode enviar até 3 clipes, de no máximo 60 segundos cada. Não inclui jogo completo. No 8º dia, ou ao acabar os 3 clipes, a análise deixa de ser grátis: R$ 49 por jogo de até 40 minutos, ou R$ 149 por mês com 4 jogos. Este chat não pede cartão e não cobra. Se você criar conta no site, o teste do aplicativo continua sendo de 30 dias, outro prazo, outro serviço. Ao continuar, você confirma que tem autorização para enviar a imagem destes atletas, inclusive menores.
>
> Responda SIM para começar. Suporte humano: (48) 99148-6176.

Sem SIM, não há análise.

**2. Conta.**

> Beleza. Você já tem conta no Scout 21? Responda TENHO ou CRIAR.
>
> Se for criar, o teste do aplicativo é de 30 dias, sem cartão. Os 7 dias deste chat são só da análise de vídeo.

**3. E-mail.**

> Me passa o e-mail da conta. Vou mandar um link para entrar. Não precisa senha aqui no WhatsApp.

**4. Como filmar, antes do primeiro clipe.**

> Manda o clipe como documento, não como vídeo da galeria. Até 60 segundos.
>
> Celular deitado, parado, num ponto alto, vendo a quadra inteira. Não acompanhe a bola. Camisas de cores diferentes. Número legível, se der.
>
> Quando eu receber, aviso. O PDF é estimativa: posse e tempo de bola. Passe não entra.

**5. Recebido.**

> Recebi o clipe. Vou analisar e te mando o PDF aqui. Se passar de 10 minutos, eu aviso.

**6. PDF.**

> PDF pronto. Posse e tempo de bola são estimativa. Passe não foi medido.
>
> Abre o link para ver no app e, quando a revisão existir, aceitar ou corrigir. Nada disso substitui o scout da comissão até você publicar.
>
> Clipes usados: X de 3. Experiência até DD/MM.

**7. Oferta, no dia 8 ou quando acabam os 3 clipes.** A frase do plano técnico.

> Seus 7 dias de análise grátis no WhatsApp terminaram (ou a cota de 3 clipes acabou). Um jogo, até 40 min, sai a R$ 49. O mês, com 4 jogos, sai a R$ 149. Este chat não cobra. Para seguir, fale com a gente no (48) 99148-6176.

**8. Upsell do app, uma vez, depois do primeiro PDF, se a pessoa ainda não tem conta.**

> Quer o elenco, a carga da semana e o scout do campeonato no mesmo lugar? O aplicativo tem teste de 30 dias, sem cartão. É separado destes 7 dias. O link está na mensagem seguinte.

**9. Indicação, só depois de um jogo pago.**

> Se um técnico indicar este chat e disser seu nome, os dois ganham 1 clipe extra de 60 segundos. Vale uma vez. Manda o contato dele para o (48) 99148-6176, não para uma lista.

**10. Humano.** Se a pessoa escrever “humano”, “atendente”, “pagar” ou “reclamação”, ou se o mesmo erro acontecer duas vezes:

> Vou te deixar com uma pessoa. Chama no (48) 99148-6176 e diz que veio do Scout 21 Vídeo. Este número daqui é o robô.

### FAQ que o robô responde

| A pessoa pergunta | Resposta |
| --- | --- |
| É de graça? | 7 dias, 3 clipes de 60 segundos, sem cartão. Jogo completo é R$ 49. O mês, com 4 jogos, é R$ 149. |
| Precisa de cartão? | Não. Nem agora, nem no fim dos 7 dias. Para continuar, você fala com a gente. Este chat não cobra. |
| E os 30 dias do site? | São o teste do aplicativo: elenco, carga, campeonato. Outro prazo. Criar conta não ganha jogo de 40 min de graça. |
| Analisa passe? | Ainda não. O PDF traz posse estimada e tempo de bola. Passe fica de fora até a gente ter prova. |
| O gol sai sozinho? | Não. O placar é o que você confirmar. |
| Serve para futebol de campo? | Neste começo, futsal. |
| Meu vídeo tem menor de idade. | Só seguimos se você confirmar que tem autorização de quem é responsável. Sem isso, a gente não analisa. |
| O arquivo não entra. | Até 60 segundos na experiência, enviado como documento. Jogo longo, depois de pago, sobe pelo link que eu mandar ou pelo Drive compartilhado. YouTube e Instagram a gente não baixa. |
| Quanto tempo demora? | Clipe: a meta é cerca de 10 minutos. Se atrasar, eu aviso. Jogo de 40 min: só depois de pago, e o prazo a gente fala quando a medição existir. |
| Quem é o suporte? | Pessoa de verdade no (48) 99148-6176. |

### Erro

| Situação | Texto |
| --- | --- |
| Arquivo grande ou longo demais | Este clipe passou do limite da experiência (60 segundos, como documento). Corta um lance e manda de novo. Jogo inteiro é o pacote pago. |
| Veio comprimido, sem dar para ver a quadra | Não consegui ver a quadra com clareza. Filma deitado, parado, de um ponto alto, e manda de novo como documento. |
| Link de YouTube ou Instagram | Eu não baixo vídeo dessas redes. Manda o arquivo ou, no pacote pago, um link do Drive compartilhado. |
| Sem o SIM | Antes do vídeo preciso do seu sim no texto dos 7 dias e da autorização da imagem dos atletas. |
| Segundo clipe enquanto o primeiro roda | Ainda estou no clipe anterior. Te chamo quando o PDF sair. |
| Cota ou dia 8 | A mensagem de oferta da etapa 7. Nenhum job novo. |
| Teto de GPU do mês da Scout | Análise pausada por hoje. Chama no (48) 99148-6176 se for urgente. |
| Falha técnica | Não consegui fechar este clipe. Não contei na sua cota. Pode mandar de novo uma vez. Se repetir, fala com a gente no (48) 99148-6176. |

### Atendimento humano

O 99148 responde venda, pagamento, escolinha, liga, exclusão de dados e reclamação. Horário: comercial, o que o Bruno definir (sugestão: dias de semana, 9h às 18h, horário de Brasília). Fora disso, o robô avisa o horário e não promete resposta na hora.

O robô não improvisa desconto. Desconto de liga e escolinha é conversa humana.

---

## 4. Uso

### Como filmar

Guia único, no chat e num carrossel do Instagram. Se o técnico não seguir, o PDF piora, e a culpa não é “da inteligência”.

1. Celular deitado.
2. Parado. Tripé, grade ou uma cadeira em cima da mesa. Não filmar correndo atrás da bola.
3. Ponto alto, vendo as duas metas e as quatro linhas. Futsal cabe. Se a câmera corta metade da quadra, a posse mente.
4. Camisas de cores diferentes. Goleiro pode ser a terceira cor. Duas equipes de branco não têm análise de time.
5. Luz decente. Contra a janela ou no escuro, a bola some.
6. 60 segundos na experiência. Um lance longo ou um trecho contínuo, não um monte de cortes.
7. Enviar como documento, para o WhatsApp não esmagar o arquivo.
8. Número nas costas ajuda o app a achar o atleta. Sem número no elenco, o PDF fala “camisa 10” e a revisão pede o nome.

Jogo de 40 min, no pacote pago: o mesmo enquadramento, arquivo pelo link de upload ou Drive “qualquer pessoa com o link”. Não cabe como arquivo solto no WhatsApp.

### O PDF, página por página

Visual do produto: fundo `#09090b`, destaque `#00f0ff`, título em Montserrat itálico, texto em DM Sans. Rodapé com Scout 21 e o (48) 99148-6176.

| Página | O que a pessoa vê | O que não aparece no começo |
| --- | --- | --- |
| 1. Capa | Times, data, selo “estimativa automática”. Placar só se a pessoa confirmou. | Placar inventado |
| 2. Posse | Segundos com e sem bola, e a regra: jogador mais próximo da bola. Se a bola sumiu demais, a página diz “posse não estimada”. | Donut falso |
| 3. Atletas | Até cinco destaques por tempo de bola ou por lance aceito. Na experiência, muitas vezes só cor e número. | Ranking de passe |
| 4. Lances | Até oito frames, com o tempo. | Gol automático |
| 5. Fecho | Link para o app e a frase de que isso não substitui o scout da comissão até publicar. | Mapa da quadra |

Mapa da quadra fica para quando a homografia for honesta. Não há página vazia no lugar.

### O que aparece no app

Na experiência e no MVP, o PDF chega no WhatsApp e o link abre um status. O scout do jogo não muda sozinho.

Quando a revisão existir, o técnico vê cada lance, aceita, rejeita ou troca o atleta, e só então publica. Publicar grava a posse no mesmo lugar que a coleta ao vivo já usa, marcado como vinda do vídeo. Se o jogo já foi coletado à mão, o vídeo não apaga essa coleta.

Passe, assistência e passe errado não entram. Desarme e chute, quando aparecerem, são sugestão para a pessoa aceitar. Minutos em quadra continuam vindo do controle humano, não do rastreamento.

### Limites honestos, em linguagem de anúncio

Dá para dizer:

- “Você recebe uma estimativa de posse e de tempo de bola.”
- “Funciona melhor com câmera parada e camisas diferentes.”
- “Você confirma o que entra no scout.”

Não dizer:

- “Marca todos os passes.”
- “Substitui o mesário.”
- “Descobre o craque sozinho.”
- “Funciona com qualquer vídeo do Instagram.”

Se o PDF vier fraco, a resposta comercial é o guia de filmagem, não um pedido de desculpas genérico.

---

## 5. Marketing

Regra de ouro: anúncio pago só depois que um clipe real, de alguém que não seja a equipe, voltar com PDF. Antes disso, orgânico e lista de 10 times. Queimar mídia num robô que ainda não responde é o gasto mais fácil de evitar.

O bot `google-ads-pro` (PR #34, ainda não misturado a este plano) serve para montar a campanha quando o Bruno mandar. Este documento não altera a conta de Ads.

### Instagram @scout21.br

Peça âncora: Reels com o vídeo de detecção já pronto. 15 a 25 segundos. Na tela, a legenda da seção 1. No fim, o preço e “7 dias, 3 clipes, no WhatsApp”.

Cortes da mesma peça:

| Formato | Conteúdo |
| --- | --- |
| Reels | A detecção rodando. Uma frase: precisão acessível, direto no WhatsApp. |
| Carrossel | 5 telas do guia de filmagem. A última é o preço. |
| Carrossel 2 | “O que o PDF traz / o que ainda não traz.” Posse sim. Passe não. |
| Stories | Enquete: “Você anota o jogo ou só assiste de novo?” Figurinha de link para o WhatsApp do robô, quando o número existir. |
| Stories de bastidor | Um frame do PDF, com o selo de estimativa, sem nome de menor. |

Três posts por semana no primeiro mês. Sem impulsionamento até a regra de ouro.

### Calendário das 4 primeiras semanas de oferta

A semana 1 desta tabela só começa quando o robô já devolve PDF de clipe. Não é a semana de construir o modelo.

| Semana | O que sai | O que não sai |
| --- | --- | --- |
| 1 | Reels da detecção. Carrossel do guia. 10 técnicos convidados na mão, pelo Bruno. | Ads. Lista comprada. Post em grupo sem o admin autorizar. |
| 2 | Segundo Reels, com um depoimento curto de quem recebeu PDF no beta, se houver autorização. Stories com a pergunta do scout. | Promessa de passe. Pacote escolinha, se a GPU do jogo de 40 min ainda não foi medida. |
| 3 | Carrossel “PDF por dentro”. Um texto no blog (abaixo). Primeira conversa com uma liga, sem preço fechado no post. | Meta Ads ainda desligado, salvo o Bruno ter visto os 10 PDFs e dito sim. |
| 4 | Oferta do mês (R$ 149) para quem já teve PDF. Pedido de indicação. Revisão dos textos que a gente não usou. | Desconto relâmpago. Modelo de marketing em massa no WhatsApp. |

### Google Ads **[GASTA DINHEIRO]**

Sugestão, para o `google-ads-pro` redigir quando o Bruno autorizar. Não criar campanha a partir deste arquivo.

- Campanha nova, separada da campanha de cadastros que já existe. Aquela tem a palavra “grátis” como negativa. Esta oferta fala em 7 dias. Misturar as duas derruba o anúncio ou o cadastro do app.
- Rede de pesquisa. Intenção: “scout futsal”, “análise de jogo futsal”, “scout pelo celular”.
- Anúncio: “Scout de futsal no WhatsApp. 7 dias, 3 clipes. Depois, R$ 49 o jogo.”
- Destino: o WhatsApp do robô, com o texto “Quero analisar um jogo do meu time.” Não o 99148. Não a home genérica, senão a pessoa cai no teste de 30 dias e não no vídeo.
- Orçamento sugerido de prova: R$ 30 por dia, por 14 dias (cerca de R$ 420). Teto de CPC na casa do que a campanha de cadastros já usa como referência (por volta de R$ 4), a confirmar na conta antes de ligar.
- Conversão que importa: conversa iniciada e, melhor, PDF entregue. Clique sozinho não paga a conta.
- Negativar: emprego, vaga, treino grátis, regras de futsal, jogo de videogame, “download”.

### Meta Ads **[GASTA DINHEIRO]**

- Objetivo de prova: conversa no WhatsApp, não curtida.
- Público: Brasil, 25 a 54 anos, interesse em futsal, treinador, escolinha. Sem lookalike até existir uma lista de quem recebeu PDF.
- Criativo: o mesmo Reels da detecção, com a legenda de estimativa.
- Orçamento sugerido: R$ 20 por dia, por 14 dias (cerca de R$ 280), e só depois dos 10 times do beta.
- Parar se o custo por conversa iniciada passar de R$ 15, ou se a pessoa chega e não manda o SIM. Esses cortes são metas de prova, não histórico.

Soma sugerida de mídia nas duas provas, se as duas rodarem: cerca de R$ 700. Não rodam juntas na primeira quinzena. Google primeiro, se a busca já existe. Meta se o Reels orgânico mostrar que as pessoas assistem até o preço.

### Parcerias

| Parceiro | O que se pede | O que se oferece | O que não se faz |
| --- | --- | --- | --- |
| Liga e federação | Um recado oficial aos técnicos, ou uma mesa na abertura | Experiência de 7 dias para os técnicos da competição. Preço de liga só em conversa. | Post com tabela de desconto inventada |
| Influenciador de futsal | Um Reels com o clipe dele, filmado do jeito do guia | 1 mês (4 jogos) em troca do vídeo, se o Bruno topar o custo de GPU. Marcar **[GASTA DINHEIRO]** mesmo sem mídia, porque a GPU roda. | Pagamento de cachê sem um teto escrito |
| Escolinha âncora | 3 equipes no beta | O pacote, quando o preço estiver medido, com o Bruno no 99148 | Prometer conferência humana do scout |

### Grupos de WhatsApp de técnicos

Não entrar em grupo para disparar oferta. O caminho é: o Bruno, ou um técnico que já recebeu PDF, pede licença ao admin e manda um único recado.

> Sou o Bruno, do Scout 21. A gente lê um clipe de futsal e devolve posse estimada num PDF, pelo WhatsApp. 7 dias, 3 clipes de 60 segundos, sem cartão. Depois, R$ 49 o jogo. Quem quiser, chama no número do Scout 21 Vídeo. Dúvida de pessoa, (48) 99148-6176.

Um recado por grupo. Sem arquivo de lista. Sem a bridge da VPS.

### Site, SEO, blog

A home de hoje vende o teste de 30 dias do app (“seu elenco está pronto para treinar forte hoje?”). Não trocar essa frase.

Quando for a hora de implementar, uma seção nova, abaixo da dobra: Scout 21 Vídeo, a promessa, os 7 dias, o preço, o botão para o WhatsApp do robô. A página legal ganha o parágrafo dos 7 dias sem apagar os 30 da conta. Este PR não edita o site.

Blog, um texto só no começo, não uma máquina de artigo:

Título de trabalho: “Como tirar posse de bola de um clipe de futsal com o celular.”

Conteúdo: o guia de filmagem, o que é estimativa, o que é passe (ainda não), o preço, o link do WhatsApp. Isso é o SEO. Palavra-alvo: scout futsal e análise de jogo de futsal. Sem prometer posição no Google.

### Indicação

Depois de um jogo pago, os dois lados ganham 1 clipe de 60 segundos. Uma vez por telefone. O clipe extra respeita o teto de GPU do mês. A indicação chega no 99148 com o nome de quem indicou, para não virar corrente.

### Funil e metas

Não há histórico desta oferta. Os números são alvo para o beta, não previsão.

| Etapa | Meta de prova |
| --- | --- |
| Conversa iniciada → SIM no opt-in | 60% |
| SIM → primeiro PDF | 50% |
| PDF → pago em 14 dias (R$ 49 ou R$ 149) | 15% |
| CAC de quem paga o mês | Até R$ 80, para o mês de R$ 149 se pagar no primeiro ciclo |
| CAC de quem paga só um jogo | Até R$ 25, senão o avulso não financia anúncio e a gente empurra o mês |
| Churn do mês | Abaixo de 10% no segundo mês, entre quem publicou pelo menos um jogo no app |

Se o CAC do mês passar de R$ 80 na prova, desliga a mídia e volta para grupo, liga e indicação. O produto ainda pode ser bom com venda manual.

---

## 6. Operação

| Quem | Faz | Não faz |
| --- | --- | --- |
| Bruno | Diz sim para gasto, número novo, preço da escolinha e quem está pago. Fecha liga. | Não precisa revisar cada PDF |
| Marketing | Textos, Instagram, blog, parágrafo legal, recado de grupo, criativo de ads | Não liga campanha sem o sim. Não muda os 30 dias da home |
| Backend | Robô, cota, `experiencia_ate`, link, publicar sem apagar coleta | Não escolhe o limiar do modelo. Não cobra |
| Coleta | Pipeline, medição de tempo e de custo, o que pode aparecer no PDF | Não atende técnico |
| App | Tela de revisão e a seção do site, quando o Bruno mandar implementar | Não chama GPU |
| Elenco | Número de camisa e categoria certos nos times do beta | Não etiqueta vídeo |

### Suporte

Primeira linha é o robô, com o FAQ. Segunda linha é o 99148, em horário comercial. Meta de resposta humana: no mesmo dia útil. Não prometer plantão de jogo no domingo neste plano.

Pedido de apagar vídeo ou conta vai para o humano e segue o prazo da página legal (até 30 dias, operação mirando 15).

### Revisão humana

Quem revisa é o técnico, no app. A Scout não oferece “a gente confere o scout” dentro de R$ 49 ou R$ 149. Se um time do beta pedir ajuda, o Bruno decide caso a caso, fora da tabela.

No beta, a Coleta olha por amostragem se o PDF está mentindo demais (bola invisível vendida como posse). Isso é controle de qualidade, não um serviço ao cliente.

### SLA que dá para prometer

| Pedido | Meta | Se estourar |
| --- | --- | --- |
| Clipe de 60 segundos | PDF em cerca de 10 minutos. Aceite interno do plano técnico: o clipe curto de prova em menos de 5 minutos depois da partida fria, quando o modelo estiver no ar. | Mensagem de atraso. Aos 20 minutos, oferece mandar de novo ou falar com o 99148. A cota não é consumida se não houver PDF. |
| Jogo de 40 min | Só no pacote pago. O prazo público espera a medição. Enquanto isso, dizer “te aviso, pode levar até uma hora” é o teto de comunicação, não uma garantia. | Não prometer horário de vestiário. |
| Suporte humano | Mesmo dia útil | O robô não inventa prazo menor |

Um job por vez por telefone. Fila visível: “você é o próximo”, não silêncio.

---

## 7. Jurídico e LGPD

O plano técnico já fechou o miolo. Aqui é o que o comercial precisa cumprir antes de anunciar.

- O opt-in `wa-experiencia-7d-1` é obrigatório. Ele cita os 7 dias, os 3 clipes, o preço do dia 8, os 30 dias da conta e a autorização de imagem, inclusive de menores.
- Base, escolinha e sub-20 entram como menor. Na dúvida, trata-se como menor. Sem o sim, não há job.
- A página legal do site mantém os 30 dias da conta e ganha um parágrafo só do Scout 21 Vídeo, com o mesmo texto dos 7 dias, antes do primeiro anúncio. Este PR não edita essa página.
- Vídeo original e frames: 30 dias, depois apaga. PDF e scout publicado seguem a conta.
- Não usar o vídeo do cliente para treinar modelo, salvo um segundo sim, desmarcado.
- Não mostrar rosto de menor em Reels, stories ou depoimento. A detecção de demonstração, se tiver atleta identificável e sem autorização de uso público, não vai para o Instagram. O Bruno confirma que o vídeo-anúncio pode ser público.
- Suboperadores a citar na política, antes do primeiro cliente: WhatsApp (Meta), Supabase, provedor de GPU. Sem Vast e sem máquina de terceiro desconhecido.
- Exclusão e “meus dados”: o 99148, com o prazo já prometido na página legal.

Termos curtos, em linguagem do chat, não um contrato de transmissão. O aditivo de operador (Scout 21 trata a imagem a pedido do técnico) é texto jurídico antes da produção, não um post.

---

## 8. Cronograma, metas, riscos, decisões, gasto

A contagem começa no dia em que o Bruno disser “pode”. Até lá, zero gasto.

### Semanas

| Quando | Nome | Pronto quando |
| --- | --- | --- |
| Semanas 1 e 2 | MVP do clipe | Número novo do robô no ar. Opt-in com os 7 dias. Um clipe de prova vira PDF no WhatsApp. Nada é escrito no scout. Passe não aparece. Parágrafo legal redigido, ainda que a página só mude num PR futuro. GPU com teto. |
| Semanas 3 e 4 | Beta com 10 times | 10 técnicos convidados recebem pelo menos um PDF. Pelo menos 5 filmam do jeito do guia. Coleta anota custo real de GPU do clipe e, se der, de um jogo de 40 min. Sem anúncio pago. Instagram orgânico com o Reels de detecção, se o Bruno liberar a imagem. |
| Semanas 5 e 6 | v1 para quem paga | Revisão no app. Jogo de até 40 min para quem o Bruno marcou como pago. Oferta do dia 8 funcionando. Mês a R$ 149 oferecido a quem teve PDF. Ads só se os 10 PDFs prestarem e o Bruno disser o valor. |
| Depois | v2 | Mapa, passe com prova, preço dentro do app, pacote escolinha anunciado com custo medido. Fora deste lançamento. |

Meta do beta: 10 times, não 10 mil impressões. Meta da v1: os primeiros pagantes pelo 99148, com o robô sem cobrar. Meta de conversão e CAC: a tabela da seção 5.

### Riscos de produto

| Risco | Efeito | O que se faz |
| --- | --- | --- |
| PDF fraco no primeiro clipe | A pessoa não paga e ainda comenta no grupo | Guia de filmagem antes do envio. Selo de estimativa. Não anunciar passe. |
| Anúncio antes do robô responder | Dinheiro embora e reputação no @scout21.br | Regra de ouro da seção 5. |
| 7 dias lidos como 30, ou o contrário | Suporte e sensação de armadilha | Os dois prazos na mesma mensagem de opt-in. |
| Menor em vídeo público | Problema legal | Sem sim, sem job. Sem autorização, sem Reels. |
| Grupo spamado | Ban e marca queimada | Um recado, com licença do admin. |
| Escolinha vendida antes da medição | Margem negativa | Pacote fora do anúncio até a Coleta medir. |
| Suporte e robô no mesmo número | O 99148 deixa de atender gente | Número novo para o robô. |

### Decisões do Bruno

Lista curta. O resto deste plano segue se ele não disser o contrário.

1. Nome público: Scout 21 Vídeo.
2. Número novo do robô, antes de qualquer anúncio. O 99148 fica humano.
3. Cota: 3 clipes de 60 segundos, 7 dias, teto de US$ 2 por telefone.
4. Preço público: R$ 49 o jogo, R$ 149 o mês. Escolinha R$ 399 só depois da medição.
5. Liga sem tabela, conversa no 99148.
6. Teto de GPU de US$ 50 no mês de prova, e os orçamentos de ads (R$ 30/dia Google, R$ 20/dia Meta) só com um sim separado.
7. O vídeo de detecção pode ir ao Instagram? Sim ou não, antes da semana 1 de oferta.
8. Horário do 99148. Sugestão: dias de semana, 9h às 18h, horário de Brasília.
9. Indicação: 1 clipe extra para os dois, uma vez, sim ou não.

### O que gasta dinheiro

Nada disto foi contratado.

| Item | Ordem de grandeza sugerida | Quando |
| --- | --- | --- |
| Número novo e Cloud API | Centavos por mensagem depois da franquia. Oferta em massa com janela fechada é marketing, cerca de R$ 0,32 cada, e não está no plano. | Sim, antes de abrir o número. |
| GPU (Modal ou equivalente) | Teto US$ 50 no mês de prova. Experiência: até US$ 2 por telefone. | Sim, antes da primeira conta. |
| Google Ads | Cerca de R$ 30/dia por 14 dias. | Sim separado, depois do beta. |
| Meta Ads | Cerca de R$ 20/dia por 14 dias. | Sim separado, depois do Reels orgânico e do beta. |
| Influenciador | 1 mês de jogos em GPU, mais cachê se houver. Sem teto, não fechar. | Sim, caso a caso. |
| Storage acima da franquia | Vídeo retido 30 dias. | Sim, se o plano do banco pedir upgrade. |
| Escolinha mal precificada | Prejuízo escondido de margem. | Não anunciar até medir. |

Kaggle, bridge da VPS e GPU própria não entram na oferta.

---

## O que este plano não faz

- Não implementa robô, página, anúncio nem cobrança.
- Não muda o teste de 30 dias da conta.
- Não manda mensagem, não cria campanha, não abre conta de GPU.
- Não mergeia.
- Não substitui o plano técnico. Engenharia, SQL e pipeline continuam em [plano-whatsapp-analise-video.md](plano-whatsapp-analise-video.md).
