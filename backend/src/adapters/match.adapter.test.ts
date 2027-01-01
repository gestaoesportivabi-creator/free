import assert from 'node:assert/strict';
import test from 'node:test';
import { transformMatchToFrontend } from './match.adapter';

const jogo = {
  id: 'jogo-1',
  equipeId: 'eq-1',
  adversario: 'Rival',
  data: new Date('2026-03-09T00:00:00.000Z'),
  resultado: 'V',
  golsPro: 1,
  golsContra: 0,
  postMatchEventLog: [
    { action: 'goal', time: '03:00', period: '1T', goalMethod: 'JOGO ABERTO', playerId: 'p1' },
    { action: 'passCorrect', time: '04:00', period: '1T', playerId: 'p1' },
  ],
  lineup: { players: ['p1'], bench: [], ballPossessionStart: 'us' },
  createdAt: new Date('2026-03-09T00:00:00.000Z'),
};

const equipe = {
  id: 'est-1',
  jogoId: 'jogo-1',
  minutosJogados: 40,
  gols: 1,
  golsSofridos: 0,
  assistencias: 0,
  cartoesAmarelos: 0,
  cartoesVermelhos: 0,
  passesCorretos: 1,
  passesErrados: 0,
  passesErradosTransicao: 0,
  desarmesComBola: 0,
  desarmesContraAtaque: 0,
  desarmesSemBola: 0,
  chutesNoGol: 1,
  chutesFora: 0,
  rpePartida: 8,
  golsMarcadosJogoAberto: 1,
  golsMarcadosBolaParada: 0,
  golsSofridosJogoAberto: 0,
  golsSofridosBolaParada: 0,
};

test('getById mantém o log e deriva os tempos de gol', () => {
  const match = transformMatchToFrontend(jogo, [], equipe);
  assert.equal(match.postMatchEventLog?.length, 2);
  assert.equal(match.postMatchEventCount, 2);
  assert.equal(match.teamStats.goalTimes?.length, 1);
  assert.equal(match.teamStats.passesCorrect, 1);
  assert.equal(match.teamStats.minutesPlayed, 40);
  assert.equal(match.teamStats.rpeMatch, 8);
  assert.equal(match.teamStats.yellowCards, 0);
});

test('detalhe sem lances devolve a lista vazia, não omite o campo', () => {
  const match = transformMatchToFrontend({ ...jogo, postMatchEventLog: null }, [], equipe);
  assert.deepEqual(match.postMatchEventLog, []);
});

test('detalhe sem linha de estatísticas ainda devolve o log', () => {
  const match = transformMatchToFrontend(jogo, [], undefined);
  assert.equal(match.id, 'jogo-1');
  assert.equal(match.postMatchEventLog?.length, 2);
  assert.equal(match.teamStats.goals, 1);
  assert.equal(match.teamStats.goalsConceded, 0);
  assert.equal(match.teamStats.goalTimes?.[0]?.time, '03:00 (1T)');
});

test('listagem omite o log, guarda a contagem e preserva estatísticas', () => {
  const match = transformMatchToFrontend(jogo, [], equipe, {
    includeEventLog: false,
    postMatchEventCount: 2,
  });
  assert.equal(match.postMatchEventLog, undefined);
  assert.equal(match.postMatchEventCount, 2);
  assert.equal(match.teamStats.goalTimes, undefined);
  assert.equal(match.teamStats.goals, 1);
  assert.equal(match.teamStats.passesCorrect, 1);
  assert.equal(match.teamStats.rpeMatch, 8);
  assert.deepEqual(match.lineup?.players, ['p1']);
  assert.equal(match.date, '2026-03-09');
});

test('listagem copia a posse de bola do lineup para a partida', () => {
  const match = transformMatchToFrontend(
    {
      ...jogo,
      lineup: {
        players: ['p1'],
        bench: [],
        ballPossessionStart: 'us',
        possessionSecondsWith: 70,
        possessionSecondsWithout: 30,
      },
    },
    [],
    equipe,
    { includeEventLog: false, postMatchEventCount: 2 }
  );
  assert.equal(match.possessionSecondsWith, 70);
  assert.equal(match.possessionSecondsWithout, 30);
  assert.equal(match.postMatchEventLog, undefined);
});

test('referência do vídeo ignora parâmetros, sem divulgar o link original', () => {
  const urls = ['https://www.youtube.com/watch?v=abcdefghij1&t=45', 'https://youtu.be/abcdefghij1', 'https://youtube.com/live/abcdefghij1'];
  const records = urls.map(videoUrl=>transformMatchToFrontend({...jogo,videoUrl},[]));
  assert.match(records[0].waVideoRef!,/^[a-f0-9]{64}$/);
  assert.ok(records.every(m=>m.waVideoRef===records[0].waVideoRef && !JSON.stringify(m).includes('abcdefghij1')));
  assert.equal(records[0].waHasTeamStats,false);
  for(const videoUrl of ['https://www.youtube.com.evil.test/watch?v=abcdefghij1','file:///video','http://127.0.0.1/', 'https://youtube.com/watch?v=bad']){
    assert.equal(transformMatchToFrontend({...jogo,videoUrl},[]).waVideoRef,undefined);
  }
});
