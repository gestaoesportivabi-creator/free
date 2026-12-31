import React, { useMemo } from 'react';
import { MatchScoutingWindow } from '../MatchScoutingWindow';
import type { MatchRecord, MatchStats, Player, PostMatchEvent } from '../../types';

/** Só na máquina local. O build de produção deixa `import.meta.env.DEV` ligado, então a rota não pode depender disso. */
export function isLocalColetaPreview(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') return false;
  return window.location.pathname.replace(/\/$/, '') === '/dev/coleta';
}

const EMPTY_STATS: MatchStats = {
  goals: 0,
  assists: 0,
  passesCorrect: 0,
  passesWrong: 0,
  shotsOnTarget: 0,
  shotsOffTarget: 0,
  tacklesWithBall: 0,
  tacklesWithoutBall: 0,
  tacklesCounterAttack: 0,
  transitionErrors: 0,
};

function player(id: string, name: string, jersey: number, position: Player['position']): Player {
  return {
    id,
    name,
    nickname: name.split(' ')[0] ?? name,
    position,
    jerseyNumber: jersey,
    dominantFoot: 'Destro',
    age: 22,
    height: 175,
  };
}

const PLAYERS: Player[] = [
  player('p1', 'Leonardo Ferreira', 1, 'Goleiro'),
  player('p2', 'QA Atleta 2', 2, 'Fixo'),
  player('p3', 'QA Atleta 3', 3, 'Ala'),
  player('p4', 'QA Atleta 4', 4, 'Ala'),
  player('p5', 'QA Atleta 5', 5, 'Pivô'),
  player('p6', 'QA Atleta 6', 6, 'Ala'),
];

const SEED_EVENTS: PostMatchEvent[] = [
  {
    id: 'e1',
    time: '01:10',
    period: '1T',
    playerId: 'p2',
    playerName: 'QA',
    action: 'passCorrect',
    tipo: 'Passe',
    subtipo: 'Certo',
    passToPlayerId: 'p3',
    passToPlayerName: 'QA',
  },
  {
    id: 'e2',
    time: '02:20',
    period: '1T',
    playerId: 'p3',
    playerName: 'QA',
    action: 'shotOn',
    tipo: 'Finalização',
    subtipo: 'No gol',
    shotOriginZone: 'AREA_ADV',
  },
  {
    id: 'e3',
    time: '03:30',
    period: '1T',
    playerId: 'p5',
    playerName: 'QA',
    action: 'goal',
    tipo: 'Gol',
    subtipo: 'A favor',
    assistPlayerId: 'p4',
    assistPlayerName: 'QA',
    shotOriginZone: 'AREA_ADV',
  },
];

/** Coleta de exemplo para medir o layout em 390×844, sem gravar no servidor. */
export function ColetaMobilePreview() {
  const match = useMemo<MatchRecord>(
    () => ({
      id: 'temp-coleta-mobile',
      opponent: 'Adversário QA',
      date: '2026-12-29',
      result: 'E',
      goalsFor: 1,
      goalsAgainst: 0,
      playerStats: {},
      teamStats: { ...EMPTY_STATS, goals: 1 },
      collectionPhase: 1,
      lineup: {
        players: ['p1', 'p2', 'p3', 'p4', 'p5'],
        bench: ['p6'],
        ballPossessionStart: 'us',
        selectedPlayerIds: PLAYERS.map((item) => item.id),
        clockSnapshot: {
          currentTimeSeconds: 210,
          period: '1T',
          state: 'PAUSADO',
          isRunning: false,
          firstHalfLocked: false,
        },
      },
      postMatchEventLog: SEED_EVENTS,
    }),
    []
  );

  return (
    <MatchScoutingWindow
      isOpen
      onClose={() => undefined}
      match={match}
      players={PLAYERS}
      teams={[]}
      matchType="normal"
      selectedPlayerIds={PLAYERS.map((item) => item.id)}
      mode="realtime"
      takeFullWidth
      onSave={() => undefined}
    />
  );
}
