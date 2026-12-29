import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(resolve(__dirname, rel), 'utf8');

describe('lote 2 — nomes, zona, trave e vídeo', () => {
  it('mostra o nome do atleta no chute e no resumo do intervalo', () => {
    const source = read('../components/MatchScoutingWindow.tsx');
    expect(source).toMatch(/playerName: eventAthleteDisplayName\(player, player\?\.name\)/);
    expect(source).toMatch(/eventAthleteDisplayName\(players\.find/);
  });

  it('a tabela de eventos da coleta tem coluna de zona', () => {
    const source = read('../components/MatchScoutingWindow.tsx');
    expect(source).toMatch(/>Zona</);
    expect(source).toMatch(/data-testid="event-log-zone"/);
  });

  it('o intervalo coloca Trave na grade principal', () => {
    const source = read('../components/MatchScoutingWindow.tsx');
    const grid = source.slice(source.indexOf('data-testid="interval-goals"'), source.indexOf('Chutes e posse de bola'));
    expect(grid).toMatch(/data-testid="interval-woodwork"/);
    expect(source).toMatch(/Intervalo do 1º tempo/);
  });

  it('no celular a quadra não fica espremida pelos botões', () => {
    const windowSource = read('../components/MatchScoutingWindow.tsx');
    const courtSource = read('../components/liveScout/LiveScoutCourt.tsx');
    expect(windowSource).toMatch(/fillFace=\{isNarrowViewport\}/);
    expect(courtSource).toMatch(/preserveAspectRatio=\{fillFace \? 'none' : 'xMidYMid meet'\}/);
    expect(courtSource).toMatch(/fillFace \? 'min-h-0 flex-1'/);
    expect(courtSource).toMatch(/fillFace \? \(/);
    expect(windowSource).toMatch(/recent-events-mobile/);
    expect(windowSource).toMatch(/slice\(\)\.reverse\(\)/);
    expect(windowSource).toMatch(/beginOurGoal/);
    expect(windowSource).toMatch(/Gol adversário/);
  });

  it('a preparação junta relacionados, goleiro e os 4, e quem começa com a bola', () => {
    const table = read('../components/ScoutTable.tsx');
    const prep = read('../components/PrepStartingLineup.tsx');
    expect(table).toMatch(/Relacionados/);
    expect(table).toMatch(/PrepStartingLineup/);
    expect(prep).toMatch(/Quem começa com a bola/);
    expect(prep).toMatch(/Goleiro e os 4/);
  });

  it('o intervalo esconde card zerado e separa destaque de atenção', () => {
    const source = read('../components/MatchScoutingWindow.tsx');
    expect(source).toMatch(/Não conta o gol/);
    expect(source).toMatch(/interval-attention/);
    expect(source).toMatch(/Mapa do 1º tempo/);
    expect(source).toMatch(/firstHalfStats.shotsPost > 0/);
  });

  it('login separa o link mágico da senha esquecida', () => {
    const source = read('../components/Login.tsx');
    expect(source).toMatch(/login-magic-link/);
    expect(source).toMatch(/min-h-\[52px\]/);
  });

  it('a página de vídeo não mostra a simulação local do gating', () => {
    const source = read('../components/whatsappVideo/ScoutVideoUpgradePage.tsx');
    expect(source).not.toMatch(/Simulação local do gating/);
    expect(source).not.toMatch(/dia_8/);
    expect(source).toMatch(/7 dias/);
    expect(source).toMatch(/APP_TRIAL_DIAS/);
  });
});
