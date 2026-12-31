/** Dados do exemplo experimental Concórdia 0 × 3 Itajaí. Sem endosso dos clubes. */

export const EXAMPLE_MATCH = {
  home: 'Concórdia',
  away: 'Itajaí',
  scoreHome: 0,
  scoreAway: 3,
  label: 'Análise experimental',
  disclaimer:
    'Análise experimental de um jogo. Concórdia e Itajaí não são apresentados como clientes e não endossam o Scout21.',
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

export const DEMO_QUESTIONS = [
  {
    id: 'placar',
    q: 'Qual foi o placar?',
    a: 'Concórdia 0 × 3 Itajaí. Os três gols do exemplo entram como gols sofridos na leitura experimental.',
  },
  {
    id: 'finalizacoes',
    q: 'Quem finalizou mais?',
    a: 'No recorte do exemplo, Concórdia soma 35 finalizações e Itajaí 19. Volume alto de finalização não virou gol para o mandante.',
  },
  {
    id: 'escanteios',
    q: 'Como ficaram escanteios e faltas?',
    a: 'Escanteios 5–2 para Concórdia. Faltas 3–6, com mais infrações do Itajaí neste recorte.',
  },
  {
    id: 'treino',
    q: 'Dá para montar o treino de amanhã?',
    a: 'Sim, no exemplo: 8 jogadores, 20 minutos, pressão alta. Ativação, saída sob pressão e jogo condicionado.',
  },
] as const;

export const TRAINING_BLOCKS = [
  { ordem: 1, titulo: 'Ativação', duracao: '4 min', descricao: 'Rondo 4x2 em espaço curto.' },
  {
    ordem: 2,
    titulo: 'Saída sob pressão',
    duracao: '10 min',
    descricao: 'Goleiro + 3 contra 3, alvo no lado contrário.',
  },
  {
    ordem: 3,
    titulo: 'Jogo condicionado',
    duracao: '6 min',
    descricao: '4x4 com ponto extra se recuperar a bola em 5 segundos.',
  },
] as const;

export const FAQ_ITEMS = [
  {
    q: 'Como começo a experimentar?',
    a: 'Pelo botão Experimentar pelo WhatsApp. Nesta página o envio real está desativado: você vê a demonstração. As condições aparecem no atendimento.',
  },
  {
    q: 'Preciso preencher um formulário longo?',
    a: 'Não. O objetivo é iniciar a conversa. O atendimento conduz ao cadastro, à análise e ao aplicativo.',
  },
  {
    q: 'Concórdia e Itajaí são clientes?',
    a: 'Não. O placar e os números entram como análise experimental de um jogo. Não há endosso dos clubes.',
  },
  {
    q: 'Quais são o prazo, o preço e a franquia?',
    a: 'As condições aparecem no atendimento. Aguardando decisão comercial.',
    pending: true,
  },
  {
    q: 'O clique no botão já inicia a conversa?',
    a: 'O clique registra a intenção de contato. A conversa só conta como iniciada quando o servidor confirma.',
  },
  {
    q: 'O vídeo do jogo abre sozinho?',
    a: 'Não. Há um link e uma thumbnail com crédito. A página não reproduz o YouTube automaticamente.',
  },
] as const;
