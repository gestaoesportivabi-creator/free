import { describe, expect, it } from 'vitest';
import type { PostMatchEvent } from '../types';
import { listPostMatchEvents } from './postMatchEventList';

const goal: PostMatchEvent = {
  id: 'g1',
  time: '04:10',
  period: '1T',
  playerId: 'p1',
  playerName: 'Ana',
  action: 'goal',
  tipo: 'Gol',
  subtipo: 'A favor',
  shotOriginZone: 'AREA_ADV',
};

describe('lista de lances do pós-jogo', () => {
  it('mostra cada lance, com tempo, atleta, ação e zona', () => {
    const rows = listPostMatchEvents([goal]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      time: '04:10',
      period: '1T',
      player: 'Ana',
      action: 'Gol · A favor',
      zone: 'Área adv.',
      assist: '',
    });
  });

  it('gol com assistência mostra o nome completo do assistente', () => {
    const withAssist: PostMatchEvent = {
      ...goal,
      assistPlayerId: 'p2',
      assistPlayerName: 'QA',
    };
    const rows = listPostMatchEvents([withAssist], { p1: 'Ana', p2: 'QA Atleta 2' });
    expect(rows[0].assist).toBe('QA Atleta 2');
  });

  it('gol do adversário aparece como sofrido e, sem zona, fica fora do mapa', () => {
    const conceded: PostMatchEvent = {
      ...goal,
      id: 'g2',
      playerName: 'Adversário',
      subtipo: 'A favor',
      isOpponentGoal: true,
      shotOriginZone: undefined,
    };
    const rows = listPostMatchEvents([conceded]);
    expect(rows[0].action).toBe('Gol sofrido');
    expect(rows[0].zone).toBe('Sem região · entra na contagem e fica fora do mapa');
  });

  it('desarme sem zona diz que ficou sem região', () => {
    const tackle: PostMatchEvent = {
      ...goal,
      id: 't1',
      action: 'tackle',
      tipo: 'Desarme',
      subtipo: 'Com bola',
      shotOriginZone: undefined,
    };
    const rows = listPostMatchEvents([tackle]);
    expect(rows[0].zone).toBe('Ficou sem região');
  });

  it('chute com apelido automático mostra o nome completo do elenco', () => {
    const shot: PostMatchEvent = {
      ...goal,
      id: 's1',
      action: 'shotOn',
      tipo: 'Finalização',
      subtipo: 'No gol',
      playerName: 'QA',
    };
    const rows = listPostMatchEvents([shot], { p1: 'QA Atleta 2' });
    expect(rows[0].player).toBe('QA Atleta 2');
  });

  it('lance sem id ganha chave própria na lista', () => {
    const rows = listPostMatchEvents([
      { ...goal, id: '' },
      { ...goal, id: '' },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['lance-0', 'lance-1']);
  });
});
