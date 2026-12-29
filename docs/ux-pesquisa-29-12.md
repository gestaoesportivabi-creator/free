# Pesquisa de UX — 29/12/2026

Pedido do Bruno, 29/12/2026 14:23 BRT. Resumo curto para a coleta ao vivo e a análise do Scout 21. Paleta, fontes e marca ficam como estão.

## O que as ferramentas de scout fazem

Fato observado nas páginas públicas:

- Hudl Sportscode e Hudl Coda separam a codificação ao vivo (janela de botões no tablet, no estádio) da análise depois, ligada ao vídeo. Fonte: [Hudl Sportscode](https://www.hudl.com/products/sportscode), [Hudl Coda](https://www.hudl.com/products/coda).
- O estudo de caso do tagging de basquete da Hudl descreve botões grandes, cor do time e posição estável, para o auxiliar marcar olhando o jogo, com o aparelho na visão periférica. Fonte: [Craig Zheng, Designing Hudl for basketball](https://craigzheng.com/hudl-basketball/).
- Nacsport diz que a análise em tempo real usa um modelo mais simples, com menos botões, e que o aprofundamento fica para depois. O app Live enfatiza rever o lance na hora, no celular. Fontes: [Nacsport, análise em tempo real](https://www.nacsport.com/blog/en-us/Tips/analysis-real-time), [Nacsport Live](https://www.nacsport.com/live.php?lc=en-us).
- Wyscout e StatsBomb (hoje Hudl StatsBomb) são ferramentas de análise depois do jogo: filtro, mapa de chute, vídeo ao lado do dado. Não são a tela de coleta na beira da quadra. Fontes: [Hudl Wyscout](https://www.hudl.com/products/wyscout), [Hudl StatsBomb](https://www.hudl.com/products/statsbomb/platform), [StatsBomb IQ Live](https://statsbomb.wpengine.com/what-we-do/iq-live/).
- Não há, nesta pesquisa, um produto público de futsal com documentação de UX tão rica quanto futebol ou basquete. O padrão útil é o mesmo: poucos toques ao vivo, revisão individual do lance depois.

Leitura para o Scout 21:

- Ao vivo, o técnico precisa de alvo grande, estado visível (período, placar, zona escolhida) e um lance que não muda sozinho no meio do fluxo.
- Depois do jogo, a análise precisa da lista de cada lance, não só do total. Trave é um resultado próprio, separado de “no gol” e “fora”.
- Partida ainda em coleta não tem resultado. “Vitória” só cabe quando o jogo acabou.

## Boas práticas usadas nesta sprint

- Nielsen: estado visível, linguagem do técnico (sem código interno), desfazer ou cancelar, prevenção de erro, reconhecer em vez de lembrar. Fonte: [10 heurísticas, NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/).
- Fitts: alvo maior e mais perto do toque anterior erra menos. Na coleta, zona, atleta e resultado precisam ficar perto uns dos outros. Fonte: [Fitts’s Law, NN/g](https://www.nngroup.com/articles/fitts-law/).
- Toque: Material pede alvo de pelo menos 48×48 dp; Apple, 44×44 pt. Fontes: [Material accessibility](https://m2.material.io/design/usability/accessibility/), [Apple HIG accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility).
- Uma mão e ar livre: contraste alto, texto curto, ação principal na área do polegar. Apple pede testar cor sob sol, porque o contraste cai. Fonte: [Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color).
- Onboarding progressivo, empty state e feedback: a tela vazia diz o próximo passo; cada toque confirma o que foi gravado. Isso segue as heurísticas 1, 6 e 9 da NN/g.

## Auditoria do fluxo, como técnico

Ordem pedida: landing → cadastro/login/trial → onboarding → elenco → calendário/partida → preparação → `/scout-realtime` → pós-jogo → wellness/PSE → dashboard/ranking/portal → `/dashboard/revisao-whatsapp` e `/scout-21-video`.

Atrito alto encontrado no código desta branch, e o que entra nesta sprint:

| Onde | Atrito | Nesta sprint |
| --- | --- | --- |
| Coleta, gol | Com a assistência pendente, tocar outra zona trocava a região do gol | Travar a zona enquanto o gol está aberto |
| Calendário e análise | Partida `em_andamento` aparecia como Vitória, Derrota ou Empate | Mostrar “Em andamento” |
| Resumo do intervalo | O cartão “Chutes” precisa contar só chute, sem gol | Contar chute do 1º tempo, sem gol |
| Estatísticas do pós-jogo | Trave não tinha cartão próprio | Cartão “Trave”, lido da fita |
| Pós-jogo | A fita mostrava totais, sem a lista de cada lance | Lista individual de eventos |
| `/scout-21-video` | A página mostrava “Rascunho” e códigos `dia_8`, `plano_mes` | Texto de técnico; a cobrança continua desligada |

O que ficou de fora de propósito: homepage, saída da coleta sem reload, restore de `clockSnapshot`, identidade visual, cobrança real, trial novo.

## Fontes

- https://www.hudl.com/products/sportscode
- https://www.hudl.com/products/coda
- https://craigzheng.com/hudl-basketball/
- https://www.nacsport.com/blog/en-us/Tips/analysis-real-time
- https://www.nacsport.com/live.php?lc=en-us
- https://www.hudl.com/products/wyscout
- https://www.hudl.com/products/statsbomb/platform
- https://statsbomb.wpengine.com/what-we-do/iq-live/
- https://www.nngroup.com/articles/ten-usability-heuristics/
- https://www.nngroup.com/articles/fitts-law/
- https://m2.material.io/design/usability/accessibility/
- https://developer.apple.com/design/human-interface-guidelines/accessibility
- https://developer.apple.com/design/human-interface-guidelines/color
