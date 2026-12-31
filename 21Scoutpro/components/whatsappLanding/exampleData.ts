/** Dados do exemplo experimental Concórdia 0 × 3 Itajaí. Sem endosso dos clubes. */

export const EXAMPLE_MATCH = {
  home: 'Concórdia',
  away: 'Itajaí',
  scoreHome: 0,
  scoreAway: 3,
  label: 'Análise experimental',
  disclaimer:
    'Análise experimental de um jogo. Concórdia e Itajaí não são apresentados como clientes e não endossam o Scout21.',
  goalNote:
    'No lance de 1:28:39, o goleiro adversário marcou por cobertura antes da recomposição do Concórdia.',
} as const;

export const EXAMPLE_STATS = [
  { key: 'gols', label: 'Gols', home: 0, away: 3 },
  { key: 'finalizacoes', label: 'Finalizações', home: 35, away: 19 },
  { key: 'escanteios', label: 'Escanteios', home: 5, away: 2 },
  { key: 'faltas', label: 'Faltas', home: 3, away: 6 },
] as const;

export const EXAMPLE_VIDEO = {
  href: 'https://www.youtube.com/watch?v=QxCDgDSb2pk&t=5319s',
  thumb: 'https://i.ytimg.com/vi/QxCDgDSb2pk/hqdefault.jpg',
  title: 'Concórdia × Itajaí — transmissão no YouTube',
  credit: 'Vídeo publicado no YouTube. Crédito ao canal da transmissão. Gol em 1:28:39.',
  goalAt: '1:28:39',
} as const;

export const PHONE_DEMO_STEPS = [
  {
    side: 'out' as const,
    text: 'Envio do link: youtube.com/watch?v=QxCDgDSb2pk',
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
    text: 'Relatório: Concórdia 0 × 3 Itajaí. Finalizações 35–19.',
  },
  {
    side: 'in' as const,
    text: 'Problema tático: cobertura em 1:28:39 antes da recomposição.',
  },
  {
    side: 'in' as const,
    text: 'Treino: recomposição, 8 jogadores, 20 minutos.',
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
    a: 'Demonstração: no exemplo, o gol de cobertura em 1:28:39 acontece antes da recomposição do Concórdia. A leitura aponta atraso para fechar o corredor depois da perda.',
  },
  {
    id: 'decisivo',
    q: 'Qual foi o momento decisivo?',
    a: 'Demonstração: o lance de 1:28:39. O goleiro adversário marcou por cobertura antes da recomposição do Concórdia. Esse gol abre o 0 × 3 do exemplo.',
  },
  {
    id: 'saida',
    q: 'Como melhorar nossa saída de pressão?',
    a: 'Demonstração: no recorte, o volume de finalização do Concórdia (35–19) não virou gol. A saída precisa de linha de passe curta e apoio do goleiro quando o adversário sobe.',
  },
  {
    id: 'amanha',
    q: 'O que treinar amanhã?',
    a: 'Demonstração: treino da recomposição depois da perda, com retorno rápido ao corredor central e cobertura do goleiro.',
  },
  {
    id: 'oito',
    q: 'Tenho apenas oito jogadores, como adaptar?',
    a: 'Demonstração: adaptar o mesmo tema para 8 jogadores e 20 minutos — ativação curta, saída sob pressão e jogo condicionado.',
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
    text: 'Monte o treino da recomposição a partir desse gol de cobertura.',
  },
  {
    side: 'in' as const,
    text: 'Treino da recomposição: perda, retorno ao corredor e cobertura do espaço que o goleiro atacou.',
  },
  {
    side: 'out' as const,
    text: 'Tenho só oito jogadores e vinte minutos.',
  },
  {
    side: 'in' as const,
    text: 'Adaptação: 8 jogadores, 20 minutos. Ativação 4 min, saída sob pressão 10 min, jogo condicionado 6 min.',
  },
  {
    side: 'out' as const,
    text: 'E se o adversário pressionar alto?',
  },
  {
    side: 'in' as const,
    text: 'Nova adaptação: encurtar a saída, goleiro como linha de passe e ponto extra se recuperar a bola em 5 segundos.',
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
    a: 'Sim. A proposta desta página é enviar o link do jogo. O exemplo usa thumbnail e link, sem reproduzir o vídeo sozinho.',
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
