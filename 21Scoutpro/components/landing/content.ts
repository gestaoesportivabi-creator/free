/**
 * Copy da homepage em um lugar só. Trocar modalidade, preço ou fundador
 * não deve exigir mexer em layout.
 */

/** Modalidade citada na copy. O produto é futsal-nativo (Goleiro/Fixo/Ala/Pivô). */
export const SPORT = 'futsal';

export const HERO = {
  title: 'Saiba quem jogou bem e quem está pronto.',
  // Termos das campanhas de Ads (scout, elenco, gestão) ficam acima da dobra.
  support: `Scout ao vivo do banco e gestão do elenco com carga e bem-estar pelo Telegram. Feito para o ${SPORT}.`,
  cta: 'Começar teste grátis',
  secondary: 'Ver como funciona',
  guarantee: ['30 dias', 'Sem cartão', 'Cancele quando quiser'],
} as const;

/**
 * Preço público. `null` enquanto o Stripe não tiver preço em produção
 * (billing desligado): a página explica o dia 31 sem citar valor.
 */
export const PRICE: { monthly: string; note: string } | null = null;

/**
 * TODO(Bruno): confirmar nome, cargo/clube, foto (`photo` em /public/landing/)
 * e reescrever a fala com suas palavras. Enquanto `approved` for false a
 * seção mostra o selo "Rascunho" para não ir ao ar sem revisão.
 */
export const FOUNDER = {
  approved: false,
  name: 'Bruno Menegat',
  role: `Fundador do SCOUT21 · treinador de ${SPORT}`,
  photo: null as string | null,
  initials: 'BM',
  quote:
    'Eu anotava scout no papel, no banco, e perdia metade no intervalo. O SCOUT21 nasceu disso: cada tela foi pensada para quem coleta sozinho, com o jogo rolando.',
} as const;

export const FAQS = [
  {
    q: 'Preciso de cartão para testar?',
    a: 'Não. Nem cartão, nem Pix. Nada é cobrado ao fim dos 30 dias.',
  },
  {
    q: 'O que acontece no dia 31?',
    a: 'Nada é cobrado. Se você não assinar, a conta fica em modo leitura: tudo o que registrou continua lá para consultar e exportar.',
  },
  {
    q: 'Meus atletas precisam instalar algo?',
    a: 'Não. Respondem pelo Telegram, que já têm. Também existe o portal web do atleta.',
  },
  {
    q: 'Consigo coletar sozinho durante o jogo?',
    a: 'Sim. A coleta ao vivo foi desenhada para uma pessoa só, com poucos toques por lance. Se preferir, lance pela súmula depois.',
  },
  {
    q: 'E se eu não tiver preparador físico?',
    a: 'É para esse caso. O SCOUT21 faz a leitura de carga (ACWR 7/28) e de bem-estar que faltaria montar à mão.',
  },
  {
    q: 'E se a internet oscilar na quadra?',
    a: 'A coleta faz autosave contínuo durante a sessão. Mantenha a aba aberta até confirmar o salvamento.',
  },
  {
    q: `Funciona para outras modalidades além do ${SPORT}?`,
    a: `O sistema nasceu no ${SPORT} e é otimizado para ele. Handebol e basquete funcionam com adaptações.`,
  },
] as const;

export const INCLUDED = [
  { title: 'Jogo', items: ['Coleta ao vivo', 'Coleta pela súmula', 'Scout coletivo e individual', 'Ranking', 'Tabela de campeonato', 'Relatório em PDF'] },
  { title: 'Elenco', items: ['Cadastro e posições', 'Programação semanal', 'Convocações', 'Departamento médico', 'Portal do atleta'] },
  { title: 'Fisiologia', items: ['PSE e PSR', 'Sono e bem-estar', 'ACWR 7/28', 'Avaliação física (7 dobras)', 'Musculação e lesões'] },
  { title: 'Inteligência', items: ['Assistente de IA', 'Alertas interpretativos', 'Briefing pré-jogo', 'Scout do adversário'] },
] as const;

export const WHATSAPP_CLUB =
  'https://wa.me/5548991486176?text=Olá%2C%20quero%20um%20plano%20do%20SCOUT21%20para%20meu%20clube.';
