export type UndoEventLike = {
  type?: string;
  result?: string;
  playerId?: string;
  playerName?: string;
  time?: number;
  isOpponentGoal?: boolean;
  cardType?: 'yellow' | 'secondYellow' | 'red';
  cardTeam?: 'for' | 'against';
  tipo?: string;
};

export type CardMark = 'yellow' | 'secondYellow' | 'red';

function athleteUndoName(name: string | undefined): string {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'atleta';
  const first = trimmed.split(/\s+/)[0] || trimmed;
  // "QA" sozinho não identifica o atleta; o nome da fita fica inteiro.
  if (first.length <= 3) return trimmed;
  return first;
}

function actionLabel(event: UndoEventLike): string {
  if (event.type === 'goal') {
    if (event.result === 'contra') return 'Gol contra';
    if (event.isOpponentGoal) return 'Gol sofrido';
    return 'Gol';
  }
  const tipo = String(event.tipo || '').trim();
  if (tipo) return tipo;
  return 'Lance';
}

/** Texto do botão: "Desfazer: Gol de João 12'". */
export function undoActionLabel(event: UndoEventLike | null | undefined): string {
  if (!event) return 'Desfazer';
  const minute = Math.max(0, Math.floor((event.time ?? 0) / 60));
  const who = event.isOpponentGoal || event.playerId === 'OPPONENT_TEAM'
    ? 'adversário'
    : athleteUndoName(event.playerName);
  return `Desfazer: ${actionLabel(event)} de ${who} ${minute}'`;
}

/** Posse depois da fita. Passe errado e desarme sem bola entregam a bola. */
export function possessionFromEvents(
  start: 'us' | 'opponent' | null | undefined,
  events: UndoEventLike[],
): 'com' | 'sem' {
  let now: 'com' | 'sem' = start === 'opponent' ? 'sem' : 'com';
  for (const event of events) {
    if (event.type === 'pass' && event.result === 'wrong') now = 'sem';
    if (event.type === 'tackle' && event.result === 'withoutBall') now = 'sem';
    if (event.type === 'tackle' && (event.result === 'withBall' || event.result === 'counter')) now = 'com';
  }
  return now;
}

export function cardsFromEvents(events: UndoEventLike[]): Record<string, CardMark[]> {
  const cards: Record<string, CardMark[]> = {};
  for (const event of events) {
    if (event.type !== 'card' || event.cardTeam === 'against') continue;
    const id = String(event.playerId || '').trim();
    if (!id || !event.cardType) continue;
    cards[id] = [...(cards[id] || []), event.cardType];
  }
  return cards;
}

export function playerIsExpelled(cards: CardMark[] | undefined): boolean {
  const list = cards || [];
  const yellows = list.filter((card) => card === 'yellow').length;
  return yellows >= 2 || list.includes('secondYellow') || list.includes('red');
}
