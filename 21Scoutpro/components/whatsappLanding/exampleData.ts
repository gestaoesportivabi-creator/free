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

export const EXAMPLE_SUMMARY = [
  'Resultado 0 × 3. No intervalo, 0 × 1.',
  'Finalizações do Time A: 35. O goleiro do Time B fez 17 defesas confirmadas.',
  'Defesas do goleiro do Time B no trecho final: 7 de 17, com 5min45s ou menos no relógio.',
  'O Time A exigiu pelo menos 17 defesas do goleiro do Time B. O Time B marcou duas vezes em transição.',
  'Rebotes no ataque e cobertura após a perda.',
  '1:17:58 a comissão do Time A orienta o grupo antes da cobrança de falta.',
] as const;

export const GOAL_TIMELINE = [
  {
    title: 'Primeiro gol',
    score: '0 × 1',
    lines: [
      '24:36 0 × 0. Saída. O passe aponta para a própria meta.',
      '25:50 0 × 0. Bola parada. B10 espera do lado de fora.',
      '25:51 0 × 1. B10 bate de primeira e abre o placar em bola parada.',
      'Enquanto a diferença era de um gol, o Time A criou 24 das 35 finalizações identificadas. O goleiro do Time B defendeu nove delas.',
    ],
  },
  {
    title: 'Segundo gol',
    score: '0 × 2',
    lines: [
      '1:21:12 disputa no meio.',
      '1:21:14 bola nas costas.',
      '1:21:17 finalização. Um jogador do Time B venceu a disputa e ficou diante do goleiro do Time A.',
      'O segundo gol veio com o goleiro do Time A ainda em quadra, antes do goleiro-linha anunciado em 1:22:49. Problema de cobertura em profundidade.',
    ],
  },
  {
    title: 'Terceiro gol',
    score: '0 × 3',
    lines: [
      '1:28:34 chute pressionado. A2 bate.',
      '1:28:36 o goleiro do Time B joga rápido.',
      '1:28:39 cobertura tardia. O goleiro do Time B marcou por cobertura.',
      'A prioridade é definir quem protege a meta assim que o adversário controla a bola.',
      '1:31:12 em outra bola longa, há um jogador do Time A de volta na direção da meta.',
    ],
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

export const SHOT_NOTES = [
  '1º tempo: 08:07 a 45:18. 2º tempo: 53:11 a 1:34:20. Goleiro-linha a partir de 1:23:16.',
  '31:08 o goleiro do Time B defende e o Time A ataca a sobra em 31:10.',
  '1:33:47 o pivô do Time A obriga o goleiro do Time B a espalmar. Na tentativa de A2 em 1:34:06, o goleiro ainda consegue fechar a meta com a perna.',
] as const;

export const OTHER_ANALYSES = [
  {
    title: 'Quatro caminhos',
    lines: [
      '31:08 atacar a sobra. Duas defesas em uma jogada.',
      '34:02 trocar o lado. A4.',
      '59:04 trazer para o meio. Pivô do Time A.',
      '1:05:42 vencer o duelo. Pivô do Time A.',
    ],
  },
  {
    title: 'Bola parada',
    lines: [
      '1:18:07 atacar o segundo poste. A comissão do Time A pede que A5 chegue do lado oposto.',
      '1:18:14 olhar a passagem.',
      '1:18:24 usar A4 como alternativa.',
      '1:19:13 o pivô do Time A rola.',
      '1:19:15 um jogador do Time A bloqueia. A2 escolhe bater direto.',
      '1:19:26 outra decisão. A leitura aponta a chegada de A5.',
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
    ],
  },
  {
    title: 'Goleiros',
    lines: [
      'Defesas confirmadas do goleiro do Time A: 4. Uma no primeiro tempo e três no segundo.',
      'Antecipações em destaque: 2, aos 23:26 e 1:06:14.',
      'Chutes do goleiro do Time A: 3. Dois defendidos e um com desfecho incerto.',
      'Horários citados: 36:08, 1:04:10, 1:06:14, 41:34, 42:24, 24:37.',
    ],
  },
  {
    title: 'Leitura tática',
    lines: [
      '40:33 pressionar em qualquer altura.',
      '41:04 fechar por dentro.',
      '52:04 evitar que o passe supere a linha.',
      '13:34 bloco mais baixo.',
      '1:02:10 referência no pivô do Time A. Leitura de 3x1 nesse ataque. O vídeo não permite fixar um sistema para o jogo inteiro.',
      '1:32:46 reação do Time B. A comissão do Time B pede para fechar a diagonal.',
    ],
  },
] as const;

export const SIX_PLAYERS = [
  { role: 'Pivô do Time A', note: 'Apoiar e finalizar. 59:04 e 1:33:47.' },
  { role: 'A2', note: 'Mudar o lado e participar como quinto homem. 58:53 e 1:34:06.' },
  { role: 'A3', note: 'Atacar a partir da ala. 1:08:13 e 1:25:53. Aparece na relação de reservas em 05:49.' },
  { role: 'A4', note: 'Chegar no lado oposto. 34:02 e 1:13:54.' },
  { role: 'A5', note: 'Ocupar o segundo poste. 10:53 e 1:19:26.' },
  { role: 'Goleiro do Time A', note: 'Defender o espaço e dar apoio. 1:04:10 e 1:06:14.' },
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

export const TRAINING_PLAN = [
  {
    n: '1',
    title: 'Proteger o gol na saída.',
    when: '24:37',
    dose: '3 séries de 3 min.',
    measure: 'Saídas controladas e devoluções em direção à própria meta a cada dez tentativas.',
  },
  {
    n: '2',
    title: 'Criar o desvio no segundo poste.',
    when: '1:19:15',
    dose: '12 cobranças.',
    measure: 'Cobranças no alvo e rebotes que geram outro chute.',
  },
  {
    n: '3',
    title: 'Atacar com cinco e cobrir a volta.',
    when: '1:28:34',
    dose: '4 séries de 90 s.',
    measure: 'Chutes cedidos à meta desprotegida nos cinco segundos seguintes à perda.',
  },
] as const;

export const MEETING_PLAYS = [
  { at: '24:37', title: 'Saída.', question: 'Que opção permite tirar a bola da direção do nosso gol?' },
  { at: '25:51', title: 'Bola parada.', question: 'Quem sai em B10 quando a bola é rolada?' },
  { at: '31:08', title: 'Segunda bola.', question: 'Quem acompanha o chute e chega à sobra em 31:10?' },
  { at: '34:02', title: 'Lado oposto.', question: 'Como repetir a chegada de A4 com mais espaço?' },
  { at: '59:04', title: 'Duelo do pivô do Time A.', question: 'Onde o segundo atacante deve ficar quando o pivô corta para dentro?' },
  { at: '1:19:15', title: 'Falta ensaiada.', question: 'O que o cobrador enxerga antes da saída do bloqueio?' },
  { at: '1:21:17', title: 'Profundidade.', question: 'Quem poderia cobrir a corrida do jogador do Time B após a disputa?' },
  { at: '1:23:35', title: 'Goleiro-linha.', question: 'O que fez a defesa se deslocar de um lado ao outro?' },
  { at: '1:28:39', title: 'Retorno.', question: 'Quem inicia a volta quando A2 arma o chute?' },
  { at: '1:31:12', title: 'Cobertura.', question: 'O que muda em relação à cobertura do terceiro gol?' },
] as const;

export const METHODOLOGY = [
  'Fonte única da transmissão. Revisão de sequências, áudio e placar. A planilha inclui 144 registros. Uma jogada pode gerar mais de um registro.',
  'Cada chute entra uma vez. Repetições, saídas do goleiro sem chute e tentativas interrompidas foram excluídas. Os números são mínimos observados. Tempos e leituras do relógio são aproximados.',
  'NI aparece como não identificado.',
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
