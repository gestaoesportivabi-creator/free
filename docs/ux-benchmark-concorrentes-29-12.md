# Benchmark de concorrentes — 29/12/2026

Pedido do Bruno: pesquisar concorrentes e fazer melhor.

Concorrentes olhados: Futsal Assistant, Futsal Rotation, KidScout Futsal, ScoutScore, xAssist, Soccer Stats Tracker, Nacsport, Hudl (Sportscode, Coda e Assist), Metrica, Once, LiveTag.pro, Wyscout, Catapult, Sportlyzer e TeamSnap.

## Próximo lote de UX

Começa só depois que a alta do próximo jogo estiver verde. Mesma branch, sem merge, PR #57 em rascunho. Ordem de impacto e esforço:

1. Gol com assistência em 2 toques, sem modal. A assistência vira uma faixa opcional que some sozinha depois de cerca de 4 segundos.
2. Desfazer que mostra o que vai desfazer ("Desfazer: Gol de João 12'"), reverte placar, posse e cartões e oferece "Refazer" por alguns segundos.
3. Corrigir tocando no lance na fita: trocar ação, atleta, zona ou minuto, guardando o histórico da correção.
4. Coleta offline: o lance é gravado primeiro no aparelho (IndexedDB), com fila de sincronização e indicador "Salvo / Sincronizando / Offline". Se o app fechar, a partida volta no mesmo ponto. A sincronização não pode duplicar lances: usar um id criado no aparelho.
5. Substituições em 2 toques, mostrando há quanto tempo cada atleta está em quadra.
6. Faltas acumuladas por tempo, com aviso na 4ª e destaque na 5ª, que passa a dar tiro livre sem barreira.
7. Do painel ao jogo em até 3 toques. O "Próximo jogo" segue a mesma regra do calendário.
8. Pós-jogo com compartilhar no topo: um cartão vertical 9:16 para o WhatsApp e um PDF.
9. Tela de intervalo com mapa de calor, faltas e destaques, e um único botão "Iniciar 2º tempo".
10. Wellness/PSE pelo WhatsApp sem login, com lembrete só para quem ainda não respondeu. O envio real da Meta continua desligado.
11. Revisão antes de "Finalizar coleta", listando lances sem zona, gols sem autor e possíveis duplicados, com correção em um toque.
12. +/- e melhores combinações em quadra.

## Pontos que precisam do banco

Entram nas migrações revisáveis em `docs/db/`, com SQL e rollback. O Bruno roda o SQL de produção pessoalmente.

- Tabela de períodos de cada atleta em quadra (atleta, partida, entrada e saída, em segundos de jogo). Itens 5 e 12.
- Id do lance criado no aparelho, com restrição única por partida. Item 4.
- Histórico de edições dos lances. Item 3.
- Faltas por período, que podem ser derivadas. Item 6.
- Token de resposta do wellness por atleta e por dia. Item 10.

## Onde o Scout 21 já está à frente

Não pode piorar: coleta por zona na quadra de futsal, controle de posse, fluxo completo num só produto web, relatório na hora sem precisar de vídeo, e acesso pelo navegador.

## Critério

Autoavaliação com nota 9 ou mais em 390, 1024 e 1280 antes do SHA verde. Entrega em 2 ou 3 SHAs verdes, um por grupo de itens.
