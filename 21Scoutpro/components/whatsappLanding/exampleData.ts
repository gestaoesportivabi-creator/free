/** Exemplo experimental anonimizado: Time A 0 × 3 Time B. Só números do relatório. */

export const EXAMPLE_MATCH = {
  home: 'Time A',
  away: 'Time B',
  scoreHome: 0,
  scoreAway: 3,
  label: 'Análise experimental',
  title: 'ANÁLISE EXPERIMENTAL — TIME A 0 × 3 TIME B',
  disclaimer:
    'Time A é o time analisado e perdeu de 0 × 3. Time B é o adversário. Os números são mínimos observados.',
  goalNote:
    'No lance de 1:28:39, o goleiro do Time B marcou por cobertura antes da recomposição do Time A.',
} as const;

export const EXAMPLE_STATS = [
  { key: 'gols', label: 'Gols', home: 0, away: 3 },
  { key: 'finalizacoes', label: 'Finalizações', home: 35, away: 19 },
  { key: 'escanteios', label: 'Escanteios', home: 5, away: 2 },
  { key: 'faltas', label: 'Faltas (mínimo)', home: 3, away: 8 },
] as const;

export const EXAMPLE_CLIP = {
  label: 'lance em vídeo, horário 1:28:39',
  goalAt: '1:28:39',
} as const;

export const EXAMPLE_SUMMARY_HIGHLIGHTS = [
  {
    value: '0 × 3',
    detail: '0 × 1 no intervalo',
  },
  {
    value: '35',
    detail: 'finalizações do Time A. 17 defesas confirmadas do goleiro do Time B.',
  },
  {
    value: '7 de 17',
    detail: 'defesas no trecho final, com 5min45s ou menos no relógio.',
  },
] as const;

export const EXAMPLE_SUMMARY = [
  'O Time A exigiu pelo menos 17 defesas do goleiro do Time B. O Time B marcou duas vezes em transição.',
  'Rebotes no ataque e cobertura após a perda.',
  '1:17:58 a comissão do Time A orienta o grupo antes da cobrança de falta.',
  '25:51 B10 abriu o placar em bola parada. Enquanto a diferença era de um gol, o Time A criou 24 das 35 finalizações identificadas. O goleiro do Time B defendeu nove delas.',
  '1:21:17 um jogador do Time B venceu a disputa e ficou diante do goleiro do Time A. O segundo gol veio antes de o Time A adotar o goleiro-linha (1:22:49).',
  '1:28:39 o goleiro do Time B marcou por cobertura. A prioridade é definir quem protege a meta assim que o adversário controla a bola.',
] as const;

export const GOAL_TIMELINE = [
  {
    title: 'Primeiro gol',
    score: '0 × 1',
    intro:
      'Aos 24:37, o goleiro do Time A precisou intervir diante da própria meta. A cobrança perto da área terminou com a batida de B10.',
    events: [
      {
        at: '24:36',
        score: '0 × 0',
        label: 'Saída',
        text: 'O passe aponta para a própria meta. O portador recebe perto da lateral com o adversário avançando. A devolução leva a bola para dentro da área e obriga o goleiro do Time A a agir.',
        cue: 'Abrir uma linha de passe fora da direção do gol. O apoio precisa falar antes do domínio.',
      },
      {
        at: '25:50',
        score: '0 × 0',
        label: 'Bola parada',
        text: 'B10 espera do lado de fora. A defesa se concentra junto à linha da meta. O toque curto desloca a bola para o pé esquerdo de B10, com espaço para finalizar.',
        cue: 'Combinar quem sai no toque e quem protege o poste. O primeiro passo deve acompanhar a bola rolada.',
      },
      {
        at: '25:51',
        score: '0 × 1',
        label: 'B10',
        text: 'B10 bate de primeira. A bola passa pela defesa antes que ela cubra o ângulo. A repetição em 26:20 mostra a distância entre o cobrador e B10.',
        cue: 'A comissão do Time A volta ao lance em 51:45. Para o treino, começar no recuo e só depois repetir a defesa da cobrança.',
      },
    ],
  },
  {
    title: 'Segundo gol',
    score: '0 × 2',
    intro:
      'Um jogador do Time B fez o segundo gol com o goleiro do Time A ainda em quadra. O problema aqui foi a cobertura em profundidade.',
    events: [
      {
        at: '1:21:12',
        score: '0 × 1',
        label: 'Disputa no meio',
        text: 'O Time B avança junto à lateral mais distante da câmera. A linha do Time A tenta impedir a progressão perto do círculo central.',
        cue: '',
      },
      {
        at: '1:21:14',
        score: '0 × 1',
        label: 'Bola nas costas',
        text: 'O jogador do Time B ganha a frente na disputa. A bola corre para o espaço entre a marcação e a área. Quem volta fica atrás do atacante.',
        cue: '',
      },
      {
        at: '1:21:17',
        score: '0 × 2',
        label: 'Finalização',
        text: 'O goleiro do Time A sai para reduzir o ângulo. O jogador do Time B leva a bola para a esquerda e finaliza por baixo. A narração confirma o autor em 1:21:58.',
        cue: '',
      },
    ],
    coverTitle: 'O que cobrar do defensor da cobertura',
    cover:
      'Quando o companheiro entra no duelo, o segundo defensor recua em diagonal para proteger a rota até o gol. Se os dois atacam a bola na mesma altura, o adversário pode eliminar a dupla com um toque.',
    coverCue:
      '1:21:40 rever a repetição e pausar antes da arrancada. Quem consegue ver a bola e o corredor livre ao mesmo tempo?',
  },
  {
    title: 'Terceiro gol',
    score: '0 × 3',
    intro:
      'Cinco segundos entre o chute do Time A e o gol do goleiro do Time B. O Time A ocupava a quadra de ataque. O goleiro do Time B conseguiu finalizar antes de a cobertura voltar à meta.',
    events: [
      {
        at: '1:28:34',
        score: '0 × 2',
        label: 'Chute pressionado',
        text: 'A2 bate com um adversário à frente. A bola chega ao goleiro do Time B. O último toque antes da recuperação não foi identificado.',
        cue: '',
      },
      {
        at: '1:28:36',
        score: '0 × 2',
        label: 'O goleiro do Time B joga rápido',
        text: 'O goleiro do Time B bate da própria área. Na hora do chute, o goleiro-linha ainda volta pela região central.',
        cue: '',
      },
      {
        at: '1:28:39',
        score: '0 × 3',
        label: 'Cobertura tardia',
        text: 'A bola passa por cima da recomposição. Um jogador do Time A alcança a região da meta quando o lance já está decidido. A prioridade é definir quem protege a meta assim que o adversário controla a bola.',
        cue: '',
      },
    ],
    coverTitle: 'Uma resposta para repetir',
    cover:
      '1:31:12 em outra bola longa, há um jogador do Time A de volta na direção da meta para controlar a trajetória.',
    coverCue:
      'Se o quinto jogador preparar o chute, o apoio mais recuado já inicia a volta. O mais próximo da bola tenta atrasar a reposição sem cometer falta.',
  },
] as const;

export const INDICATOR_ROWS = [
  { label: 'Gols', a1: '0', a2: '0', aTotal: '0', b1: '1', b2: '2', bTotal: '3' },
  { label: 'Finalizações', a1: '14', a2: '21', aTotal: '35', b1: '7', b2: '12', bTotal: '19' },
  { label: 'No alvo, incluindo gols', a1: '6', a2: '11', aTotal: '17', b1: '2', b2: '5', bTotal: '7' },
  { label: 'Para fora', a1: '4', a2: '5', aTotal: '9', b1: '2', b2: '1', bTotal: '3' },
  { label: 'Bloqueadas pelo rival', a1: '2', a2: '3', aTotal: '5', b1: '1', b2: '4', bTotal: '5' },
  { label: 'Desfecho não identificado', a1: '2', a2: '2', aTotal: '4', b1: '2', b2: '2', bTotal: '4' },
  { label: 'Defesas do goleiro', a1: '1', a2: '3', aTotal: '4', b1: '6', b2: '11', bTotal: '17' },
  { label: 'Escanteios a favor', a1: '2', a2: '3', aTotal: '5', b1: '1', b2: '1', bTotal: '2' },
  { label: 'Faltas cometidas (mínimo)', a1: 'não identificado', a2: '3', aTotal: '3', b1: '3', b2: '5', bTotal: '8' },
  { label: 'Amarelos confirmados', a1: 'não identificado', a2: '1', aTotal: '1', b1: '1', b2: '1', bTotal: '2' },
  { label: 'Recuperações de bola', a1: '3', a2: '1', aTotal: '4', b1: 'não identificado', b2: 'não identificado', bTotal: 'não identificado' },
] as const;

export const INDICATOR_NOTES = [
  '30:04 a narração informou três faltas do Time B e nenhuma do Time A até esse momento. O recuo em 24:37 ficou separado das faltas acumuladas.',
  '1:24:49 o Time B chegou à quinta falta do segundo tempo. O Time A tinha duas em 1:17:40 e cometeu outra sobre um jogador do Time B em 1:31:42. O total oficial ao fim da partida não foi identificado.',
  'A contagem de recuperações prioriza o Time A. Totais de passes, posse e desarmes não identificados.',
] as const;

export const SHOT_OUTCOMES = [
  { label: 'No alvo', value: '17', detail: 'O goleiro do Time B defendeu as 17.' },
  { label: 'Para fora', value: '9', detail: 'Quatro antes do intervalo.' },
  { label: 'Bloqueados', value: '5', detail: 'Três na segunda etapa.' },
  { label: 'Desfecho incerto', value: '4', detail: 'Fora da contagem no alvo.' },
] as const;

export const SHOT_WINDOWS = [
  { label: '1º tempo', range: '08:07–45:18' },
  { label: '2º tempo', range: '53:11–1:34:20' },
  { label: 'Goleiro-linha', range: '1:23:16' },
] as const;

export const SHOT_NOTES = [
  '31:08 o goleiro do Time B defende e o Time A ataca a sobra em 31:10. Vale repetir a chegada de um segundo jogador enquanto o primeiro ainda se prepara para bater.',
  '1:33:47 o pivô do Time A obriga o goleiro do Time B a espalmar. Na tentativa de A2 em 1:34:06, o goleiro ainda consegue fechar a meta com a perna. A chegada do lado oposto precisa acompanhar o chute.',
] as const;

export const OTHER_ANALYSES = [
  {
    title: 'Quatro caminhos',
    lines: [
      'Com a bola, o pivô do Time A foi referência por dentro e também saiu para receber na ala. O apoio de quem vinha de trás mudou a finalização.',
      '31:08 atacar a sobra. Duas defesas em uma jogada. O goleiro do Time B cai para defender e precisa intervir de novo em 31:10. A segunda chegada acontece antes de a defesa reorganizar a área.',
      '34:02 trocar o lado. A4. A bola chega ao fundo e atravessa a área. A4 aparece no lado oposto. O defensor bloqueia e cede escanteio.',
      '59:04 trazer para o meio. Pivô do Time A. A2 muda o lado em 58:53. O pivô recebe aberto, corta para dentro e obriga o goleiro do Time B a espalmar. Quem vem de trás deve atacar a sobra.',
      '1:05:42 vencer o duelo. Pivô do Time A. O pivô usa a pedalada para abrir a linha do chute cruzado e bate para fora. O ala oposto pode dar ao pivô a alternativa do passe rasteiro.',
    ],
  },
  {
    title: 'Bola parada',
    lines: [
      'Com o Time A em desvantagem por 1 a 0, a comissão preparou uma chegada no segundo poste e uma opção de segurança.',
      '1:18:07 atacar o segundo poste. A comissão do Time A pede que A5 chegue do lado oposto para desviar.',
      '1:18:14 olhar a passagem. O cobrador precisa reconhecer se a defesa deixou espaço para a bola atravessar.',
      '1:18:24 usar A4 como alternativa. Se o adversário recuar demais, a opção aparece por fora.',
      '1:19:13 o pivô do Time A rola. O movimento começa com o toque do pivô. A defesa já se prepara para avançar sobre a bola.',
      '1:19:15 um jogador do Time B bloqueia o chute de A2. A2 escolhe bater direto. O defensor fica na trajetória e impede o chute de chegar ao gol.',
      '1:19:26 outra decisão. A leitura aponta a chegada de A5. Testar o passe para desvio com a mesma movimentação inicial.',
    ],
  },
  {
    title: 'Goleiro-linha',
    lines: [
      'Mudança anunciada em 1:22:49. A comparação começa na reposição de 1:23:16, com 5min45s no relógio.',
      'Finalizações do Time A no trecho: 8. Sete defendidas e uma incerta.',
      'Defesas do goleiro do Time B: 7 de 11, das 11 defesas no segundo tempo.',
      'Placar do trecho: 0 × 1. O goleiro do Time B marcou por cobertura.',
      'Finalizações por cinco minutos: 1º tempo 3,5 chutes e 1,5 no alvo; 2º tempo até a troca 4,6 e 1,4; 5min45s finais 7,0 e 6,1.',
      'Oito tentativas: 1:23:35 defesa; 1:24:04 defesa; 1:25:53 defesa; 1:28:34 incerto; 1:29:57 defesa; 1:31:37 defesa; 1:33:47 defesa; 1:34:06 defesa.',
      '1:23:35 a bola passa de uma ala à outra e força o goleiro do Time B a fechar por baixo. Em 1:24:04 ele precisa se deslocar de novo. O objetivo é achar quem chega antes da recomposição do goleiro.',
      'As taxas usam o tempo de quadra. O trecho final inclui faltas e reposições, além dos ataques em 5 contra 4. A duração curta e a mudança do placar limitam a comparação.',
    ],
  },
  {
    title: 'Goleiros',
    lines: [
      'Defesas confirmadas do goleiro do Time A: 4. Uma no primeiro tempo e três no segundo.',
      'Antecipações em destaque: 2, aos 23:26 e 1:06:14.',
      'Chutes do goleiro do Time A: 3. Dois defendidos e um com desfecho incerto.',
      '36:08 chegada de trás. O goleiro do Time A avança livre e força o goleiro do Time B a espalmar. Volta a exigir defesa em 42:24, depois de um chute bloqueado.',
      '1:04:10 base pronta. O goleiro do Time A já está de frente para o chute forte. A posição reduz o deslocamento necessário para defender.',
      '1:06:14 leitura de espaço. O lançamento passa pela última linha. O goleiro do Time A sai para afastar de cabeça, antes que o atacante possa dominar.',
      '41:34 a comissão do Time A pede que o goleiro abra mais na saída. Ao se abrir, o goleiro oferece uma opção lateral e dificulta que o mesmo adversário bloqueie dois passes. Comparar com o recuo em 24:37.',
    ],
  },
  {
    title: 'Leitura tática',
    lines: [
      'O Time A alternou alturas de pressão e usou o pivô como referência. O trecho final mostra como a diagonal incomodou o Time B.',
      '40:33 pressionar em qualquer altura. A comissão do Time A pede que o primeiro defensor tire tempo de quem tem a bola. Em 40:45, orienta a condução para o lado menos confortável.',
      '41:04 fechar por dentro. O companheiro do lado oposto deve encurtar a distância até o centro, sem perder de vista o jogador aberto.',
      '52:04 evitar que o passe supere a linha. No intervalo, o treinador retoma a pressão sobre a bola como forma de reduzir as quebras de linha.',
      '13:34 bloco mais baixo. O Time A espera na própria metade e protege a área. Em 1:21:10, a primeira disputa já ocorre perto do meio.',
      '1:02:10 referência no pivô do Time A. O pivô segura, devolve e libera o lado direito. É uma leitura de 3x1 nesse ataque. O vídeo não permite fixar um sistema para o jogo inteiro.',
      '1:32:46 reação do Time B. A comissão do Time B pede para fechar a diagonal. O ataque do Time A já havia obrigado o goleiro do Time B a se deslocar em 1:23:35 e 1:24:04.',
    ],
  },
] as const;

export const SIX_PLAYERS = [
  {
    role: 'Pivô do Time A',
    note: 'Apoiar e finalizar. 59:04 corta para dentro e exige defesa do goleiro do Time B. 1:33:47 chega de frente e força o goleiro a espalmar.',
  },
  {
    role: 'A2',
    note: 'Mudar o lado e participar como quinto homem. 58:53 inverte a bola antes da jogada do pivô. 1:34:06 bate cruzado e o goleiro do Time B defende com a perna.',
  },
  {
    role: 'A3',
    note: 'Atacar a partir da ala. 1:08:13 avança pela esquerda e obriga o goleiro do Time B a defender. 1:25:53 cobra a falta de frente e exige nova defesa. Aparece na relação de reservas em 05:49.',
  },
  {
    role: 'A4',
    note: 'Chegar no lado oposto. 34:02 recebe do fundo e ganha o escanteio. 1:13:54 cobra direto e a bola passa perto da meta.',
  },
  {
    role: 'A5',
    note: 'Ocupar o segundo poste. 10:53 chega na trajetória da bola junto à meta. 1:19:26 a leitura destaca a chegada na falta.',
  },
  {
    role: 'Goleiro do Time A',
    note: 'Defender o espaço e dar apoio. 1:04:10 defende a batida forte do Time B. 1:06:14 antecipa o lançamento e afasta de cabeça.',
  },
] as const;

export const SHOT_AUTHORSHIP = [
  { role: 'Pivô do Time A', shots: '5', onTarget: '2', wide: '2', blocked: '1', uncertain: '–' },
  { role: 'A2', shots: '5', onTarget: '2', wide: '1', blocked: '1', uncertain: '1' },
  { role: 'A4', shots: '3', onTarget: '–', wide: '1', blocked: '1', uncertain: '1' },
  { role: 'Goleiro do Time A', shots: '3', onTarget: '2', wide: '–', blocked: '–', uncertain: '1' },
  { role: 'A3', shots: '2', onTarget: '2', wide: '–', blocked: '–', uncertain: '–' },
  { role: 'A5', shots: '1', onTarget: '–', wide: '–', blocked: '1', uncertain: '–' },
  { role: 'Não identificado', shots: '16', onTarget: '9', wide: '5', blocked: '1', uncertain: '1' },
  { role: 'Time A', shots: '35', onTarget: '17', wide: '9', blocked: '5', uncertain: '4' },
] as const;

export const TRAINING_NOTE =
  'As durações, repetições e medidas abaixo são sugestões de treino.';

export const TRAINING_PLAN = [
  {
    n: '1',
    title: 'Proteger o gol na saída.',
    when: '24:37',
    dose: '3 séries de 3 min.',
    exercise:
      'Três jogadores e goleiro contra dois pressionantes. Iniciar na lateral. O goleiro se abre fora da linha da meta e um companheiro oferece passe por dentro. Se a defesa recuperar, pode finalizar imediatamente.',
    measure: 'Contar saídas controladas e devoluções em direção à própria meta a cada dez tentativas.',
  },
  {
    n: '2',
    title: 'Criar o desvio no segundo poste.',
    when: '1:19:15',
    dose: '12 cobranças.',
    exercise:
      'Alternar uma defesa que avança no chute e outra que protege o fundo. O cobrador decide entre bater, servir a chegada no segundo poste ou devolver ao apoio. Manter um jogador pronto para a sobra.',
    measure: 'Registrar quantas cobranças chegam ao alvo e quantos rebotes geram outro chute.',
  },
  {
    n: '3',
    title: 'Atacar com cinco e cobrir a volta.',
    when: '1:28:34',
    dose: '4 séries de 90 s.',
    exercise:
      'Cinco atacantes enfrentam quatro defensores e goleiro. Antes da batida, combinar quem protege a meta se o goleiro-linha chutar. Após a recuperação, liberar a tentativa longa e exigir a volta imediata.',
    measure: 'Contar chutes cedidos à meta desprotegida nos cinco segundos seguintes à perda.',
  },
] as const;

export const MEETING_PLAYS = [
  { at: '24:37', title: 'Saída.', question: 'Que opção permite tirar a bola da direção do nosso gol?' },
  { at: '25:51', title: 'Bola parada.', question: 'Quem sai em B10 quando a bola é rolada?' },
  { at: '31:08', title: 'Segunda bola.', question: 'Quem acompanha o chute e chega à sobra em 31:10?' },
  { at: '34:02', title: 'Lado oposto.', question: 'Como repetir a chegada de A4 com mais espaço?' },
  { at: '59:04', title: 'Duelo do pivô do Time A.', question: 'Onde o segundo atacante deve ficar quando o pivô corta para dentro?' },
  { at: '1:19:15', title: 'Falta ensaiada.', question: 'O que o cobrador enxerga antes da saída do jogador do Time B?' },
  { at: '1:21:17', title: 'Profundidade.', question: 'Quem poderia cobrir a corrida do jogador do Time B após a disputa?' },
  { at: '1:23:35', title: 'Goleiro-linha.', question: 'O que fez a defesa se deslocar de um lado ao outro?' },
  { at: '1:28:39', title: 'Retorno.', question: 'Quem inicia a volta quando A2 arma o chute?' },
  { at: '1:31:12', title: 'Cobertura.', question: 'O que muda em relação à cobertura do terceiro gol?' },
] as const;

export const METHODOLOGY = [
  'Fonte única da transmissão. Revisão de sequências, áudio e placar. A planilha inclui 144 registros de jogo, escalação e contexto. Uma jogada pode gerar mais de um registro.',
  'Cada chute entra uma vez. Repetições, saídas do goleiro sem chute e tentativas interrompidas foram excluídas. Os números são mínimos observados. Tempos e leituras do relógio são aproximados.',
  'NI aparece como não identificado. Apenas o placar representa um total fechado.',
] as const;

export const PHONE_DEMO_STEPS = [
  {
    side: 'out' as const,
    text: 'Envio do link do jogo.',
  },
  {
    side: 'in' as const,
    text: 'Recebi o jogo. Vou montar a análise.',
  },
  {
    side: 'in' as const,
    text: 'Processando placar, estatísticas e lances.',
  },
  {
    side: 'in' as const,
    text: 'Relatório: Time A 0 × 3 Time B. Finalizações 35–19.',
  },
  {
    side: 'in' as const,
    text: 'Problema tático: cobertura em 1:28:39 antes da recomposição.',
  },
  {
    side: 'in' as const,
    text: 'Treino: proteger o gol na saída e cobrir a volta.',
  },
] as const;

export const HOW_IT_WORKS_STEPS = [
  {
    n: '01',
    t: 'Envie o jogo.',
    d: 'Mande o link do jogo pelo WhatsApp. A conversa começa sem formulário longo.',
  },
  {
    n: '02',
    t: 'Receba sua análise.',
    d: 'Receba o relatório com placar, estatísticas, gráficos, o momento decisivo e a leitura tática.',
  },
  {
    n: '03',
    t: 'Converse com o Scout21.',
    d: 'Pergunte sobre o jogo, peça o treino da equipe e continue a conversa no WhatsApp.',
  },
] as const;

export const DEMO_QUESTIONS = [
  {
    id: 'defesa',
    q: 'Onde estamos errando defensivamente?',
    a: 'Demonstração: no exemplo, o gol de cobertura em 1:28:39 acontece antes da recomposição do Time A. A leitura aponta atraso para fechar o corredor depois da perda.',
  },
  {
    id: 'decisivo',
    q: 'Qual foi o momento decisivo?',
    a: 'Demonstração: o lance de 1:28:39. O goleiro do Time B marcou por cobertura antes da recomposição do Time A. Esse gol fecha o 0 × 3 do exemplo.',
  },
  {
    id: 'saida',
    q: 'Como melhorar nossa saída de pressão?',
    a: 'Demonstração: no recorte, o volume de finalização do Time A (35–19) não virou gol. A saída precisa proteger a própria meta e cobrir a volta depois da perda.',
  },
  {
    id: 'amanha',
    q: 'O que treinar amanhã?',
    a: 'Demonstração: proteger o gol na saída, criar o desvio no segundo poste e atacar com cinco cobrindo a volta.',
  },
  {
    id: 'oito',
    q: 'Tenho apenas oito jogadores, como adaptar?',
    a: 'Demonstração: o plano do exemplo mede saídas, cobranças no alvo e chutes cedidos depois da perda. A conversa adapta a dose quando o grupo é menor.',
  },
  {
    id: 'evolucao',
    q: 'Estamos evoluindo nos últimos jogos?',
    a: 'Demonstração: esta página mostra um jogo só. A comparação entre partidas fica para a conversa e para o histórico no Scout21, quando houver mais de um jogo.',
  },
] as const;

export const TRAINING_CHAT = [
  {
    side: 'out' as const,
    text: 'Monte o treino a partir desse gol de cobertura.',
  },
  {
    side: 'in' as const,
    text: 'Três blocos: proteger o gol na saída, criar o desvio no segundo poste e atacar com cinco cobrindo a volta.',
  },
  {
    side: 'out' as const,
    text: 'O que eu meço em cada bloco?',
  },
  {
    side: 'in' as const,
    text: 'Saídas controladas a cada dez tentativas, cobranças no alvo e rebotes, e chutes cedidos à meta desprotegida nos cinco segundos seguintes à perda.',
  },
  {
    side: 'out' as const,
    text: 'E o lance de 1:28:39?',
  },
  {
    side: 'in' as const,
    text: 'O terceiro bloco parte de 1:28:34: atacar com cinco e cobrir a volta antes da cobertura tardia em 1:28:39.',
  },
] as const;

export const REPORT_PREVIEW_ITEMS = [
  'Placar',
  'Estatísticas',
  'Gráficos',
  'Momentos importantes',
  'Minutagem',
  'Análise tática',
  'Recomendações',
  'Exercícios',
] as const;

export const PLATFORM_FEATURES = [
  { label: 'Gestão do elenco', homologacao: false, status: null },
  { label: 'Histórico', homologacao: false, status: null },
  { label: 'Scout coletivo', homologacao: false, status: null },
  { label: 'Scout individual', homologacao: true, status: 'Em breve' },
  { label: 'Planejamento semanal', homologacao: false, status: null },
  { label: 'Ranking', homologacao: false, status: null },
  { label: 'Gráficos', homologacao: false, status: null },
  { label: 'Monitoramento fisiológico', homologacao: false, status: null },
  { label: 'Relatórios', homologacao: false, status: null },
  { label: 'Assistente integrado', homologacao: true, status: 'Em homologação' },
] as const;

export const FAQ_ITEMS = [
  {
    q: 'Preciso instalar algum aplicativo?',
    a: 'A conversa começa no WhatsApp. O aplicativo Scout21 entra depois, se você quiser acompanhar a temporada. As condições aparecem no atendimento.',
  },
  {
    q: 'Posso enviar um link do YouTube?',
    a: 'Sim. A proposta desta página é enviar o link do jogo. O exemplo desta página não abre vídeo nem link externo.',
  },
  {
    q: 'Posso analisar jogos dos adversários?',
    a: 'O atendimento pode receber o jogo que você quiser analisar. As condições aparecem no atendimento.',
    pending: true,
  },
  {
    q: 'Preciso ter uma conta?',
    a: 'O atendimento conduz ao cadastro quando for necessário. As condições aparecem no atendimento.',
    pending: true,
  },
  {
    q: 'Como recebo o relatório?',
    a: 'Pelo WhatsApp, depois da análise. A prévia desta página mostra placar, estatísticas, gráficos, momentos importantes, minutagem, análise tática, recomendações e exercícios.',
  },
  {
    q: 'Posso conversar sobre o jogo depois?',
    a: 'Sim. A conversa continua: você pode perguntar sobre o jogo, o problema tático e o treino.',
  },
  {
    q: 'Como funciona a integração com o Scout21?',
    a: 'A conversa começa no WhatsApp. No Scout21 a comissão acompanha elenco, jogos e a temporada. O assistente integrado está em homologação.',
  },
  {
    q: 'Quanto tempo demora uma análise?',
    a: 'As condições aparecem no atendimento.',
    pending: true,
  },
  {
    q: 'Posso utilizar com categorias de base?',
    a: 'As condições aparecem no atendimento.',
    pending: true,
  },
  {
    q: 'Como meus dados são protegidos?',
    a: 'Os dados seguem a política de privacidade do Scout21. Esta página não pede cadastro longo nem envia mensagem real enquanto o link estiver desligado.',
  },
  {
    q: 'Existe um período de experimentação?',
    a: 'As condições aparecem no atendimento.',
    pending: true,
  },
] as const;
