import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { onSoftNavigateDashboard, type SoftDashboardRoute } from './liveScoutExit';
import { matchForPendingAnalysis } from './finalizedMatchHandoff';
import type { MatchRecord } from '../types';

const scoutRoute: SoftDashboardRoute = {
  pathname: '/scout-realtime',
  currentRoute: 'app',
  leftRealtime: false,
  activeTab: 'dashboard',
};

describe('Finalizar coleta abre a análise da partida', () => {
  it('com o id da análise a saída vai para Dados do Jogo, não para a visão geral', () => {
    const next = onSoftNavigateDashboard(scoutRoute, { openAnalysis: true, analysisMatchId: 'jogo-final' });
    expect(next.activeTab).toBe('table');
    expect(next.pathname).toBe('/dashboard/partida/jogo-final');
    expect(next.leftRealtime).toBe(true);
  });

  it('abre a partida guardada mesmo quando a lista ainda não a trouxe', () => {
    const stashed = {
      id: 'jogo-final',
      opponent: 'Rival',
      date: '2026-12-31',
      status: 'encerrado',
      teamStats: { goals: 0 },
    } as MatchRecord;
    expect(matchForPendingAnalysis('jogo-final', [], stashed)?.opponent).toBe('Rival');
    const stale = { ...stashed, status: 'disponivel', opponent: 'Lista velha' } as MatchRecord;
    expect(matchForPendingAnalysis('jogo-final', [stale], stashed)?.status).toBe('encerrado');
    expect(matchForPendingAnalysis('jogo-final', [stale], stashed)?.opponent).toBe('Rival');
  });

  it('partida encerrada sem lance não volta para o seletor de coleta', () => {
    const table = readFileSync(resolve(__dirname, '../components/ScoutTable.tsx'), 'utf8');
    const guard = table.slice(table.indexOf('const isMatchNotExecuted'), table.indexOf('const isMatchNotExecuted') + 280);
    expect(guard).toMatch(/isMatchFinalizedForScout\(match\)/);
  });

  it('a coleta guarda a análise e a tabela abre essa partida', () => {
    const page = readFileSync(resolve(__dirname, '../components/RealtimeScoutPage.tsx'), 'utf8');
    const table = readFileSync(resolve(__dirname, '../components/ScoutTable.tsx'), 'utf8');
    const app = readFileSync(resolve(__dirname, '../App.tsx'), 'utf8');
    expect(page).toMatch(/stashOpenMatchAnalysis\(finalizedId\)/);
    expect(page).toMatch(/handoffToDashboardAnalysis\(finalizedId\)/);
    expect(table).toMatch(/matchForPendingAnalysis/);
    expect(table).toMatch(/setViewMode\('analysis'\)/);
    expect(app).toMatch(/peekFinalizedMatch\(\)/);
    expect(app).toMatch(/leftRealtime/);
  });
});
