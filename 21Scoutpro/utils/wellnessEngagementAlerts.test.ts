import { describe, expect, it } from 'vitest';
import { buildWellnessEngagementAlerts } from './wellnessEngagementAlerts';

describe('alertas de bem-estar / PSE da equipe', () => {
  it('média nula não gera alerta', () => {
    expect(buildWellnessEngagementAlerts([{ key: 'sono', subject: 'Sono', avg: null }])).toEqual([]);
  });

  it('desvio pequeno dentro da tolerância não alerta', () => {
    expect(buildWellnessEngagementAlerts([{ key: 'sono', subject: 'Sono', avg: 4.8 }])).toEqual([]);
  });

  it('sono abaixo da meta vira alerta; stress alto também, porque menor é melhor', () => {
    const alerts = buildWellnessEngagementAlerts([
      { key: 'sono', subject: 'Sono', avg: 4.0 },
      { key: 'stress', subject: 'Stress', avg: 3.6 },
      { key: 'humor', subject: 'Humor', avg: 5 },
    ]);
    expect(alerts.map((a) => a.key)).toEqual(['stress', 'sono']);
    expect(alerts[0].severity).toBe('critical');
    expect(alerts[1].severity).toBe('warning');
    expect(alerts[0].message).toMatch(/Acima do bem-estar ideal/);
    expect(alerts[1].message).toMatch(/Abaixo do bem-estar ideal/);
  });

  it('indicador melhor que a meta não gera alerta', () => {
    expect(buildWellnessEngagementAlerts([{ key: 'stress', subject: 'Stress', avg: 1 }])).toEqual([]);
    expect(buildWellnessEngagementAlerts([{ key: 'sono', subject: 'Sono', avg: 5 }])).toEqual([]);
  });
});
