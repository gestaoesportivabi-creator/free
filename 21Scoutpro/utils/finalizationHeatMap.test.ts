import { describe, expect, it } from 'vitest';
import {
  HEAT_CELLS,
  ORIGIN_TO_HEAT_CELL,
  aggregateFinalizationHeat,
  attackEndForPeriod,
  finalizationDensity,
  countFinalizations,
  heatCellForOrigin,
  heatCellMax,
  heatCellTotal,
  heatRampStep,
  orientZoneToAttack,
} from './finalizationHeatMap';
import type { ShotHeatSource } from './shotCourtZones';

const BOTH_HALVES: ShotHeatSource[] = [
  { type: 'shot', period: '1T', shotOriginZone: 'AREA_ADV' },
  { type: 'shot', period: '1T', shotOriginZone: 'AREA_ADV' },
  { type: 'shot', period: '2T', shotOriginZone: 'AREA_ADV' },
  { type: 'shot', period: '2T', shotOriginZone: 'LAT_AT_DIR' },
  { type: 'save', period: '1T', shotOriginZone: 'AREA_DEF' },
  { type: 'save', period: '1T', shotOriginZone: 'ENTRE_DEF' },
  { type: 'save', period: '2T', shotOriginZone: 'AREA_DEF' },
  { type: 'shot', period: '1T' },
  { type: 'shot', period: '2T', shotOriginZone: 'AT_ESQ' },
  { type: 'pass', period: '1T', shotOriginZone: 'FAIXA_AT' },
];

describe('finalizationHeatMap', () => {
  it('inverte o lado de ataque no intervalo', () => {
    expect(attackEndForPeriod('1T')).toBe('cima');
    expect(attackEndForPeriod('2T')).toBe('baixo');
    expect(attackEndForPeriod('2T', 'baixo')).toBe('cima');
    expect(orientZoneToAttack('AREA_ADV', '1T')).toBe('AREA_ADV');
    expect(orientZoneToAttack('AREA_ADV', '2T')).toBe('AREA_ADV');
    expect(orientZoneToAttack('LAT_AT_DIR', '2T')).toBe('LAT_AT_DIR');
    expect(orientZoneToAttack('CENTRO', undefined)).toBe('CENTRO');
  });

  it('divide cada metade em quatro zonas e cobre as regiões da coleta', () => {
    const attack = HEAT_CELLS.filter((cell) => cell.id.startsWith('AT_'));
    const defense = HEAT_CELLS.filter((cell) => cell.id.startsWith('DF_'));
    expect(attack).toHaveLength(4);
    expect(defense).toHaveLength(4);
    expect(new Set(Object.values(ORIGIN_TO_HEAT_CELL)).size).toBeGreaterThan(1);
    expect(heatCellForOrigin('AREA_ADV')).not.toBe(heatCellForOrigin('AREA_DEF'));
  });

  it('soma finalizações dos dois tempos no lado de ataque e ignora lance sem zona', () => {
    const ours = aggregateFinalizationHeat(BOTH_HALVES, 'ours');
    const conceded = aggregateFinalizationHeat(BOTH_HALVES, 'conceded');
    const attackCell = heatCellForOrigin('AREA_ADV');
    const defenseCell = heatCellForOrigin('AREA_DEF');

    expect(ours[attackCell]).toBe(3);
    expect(ours[heatCellForOrigin('LAT_AT_DIR')]).toBe(1);
    expect(heatCellTotal(ours)).toBe(4);
    expect(conceded[defenseCell]).toBe(3);
    expect(heatCellTotal(conceded)).toBe(3);
    expect(heatCellMax(ours)).toBeGreaterThan(0);
    expect(heatRampStep(0, 4)).toBe(0);
    expect(heatRampStep(4, 4)).toBe(4);
    expect(heatRampStep(1, 4)).toBe(1);
  });

  it('conta gol sofrido sem zona na contagem e deixa o mapa de fora', () => {
    const events: ShotHeatSource[] = [
      { type: 'goal', period: '1T', isOpponentGoal: true },
      { type: 'save', period: '1T', shotOriginZone: 'AREA_DEF' },
    ];
    expect(countFinalizations(events, 'conceded')).toEqual({ total: 2, unzoned: 1 });
    expect(heatCellTotal(aggregateFinalizationHeat(events, 'conceded'))).toBe(1);
  });

  it('não mistura feitas e sofridas no mapa contínuo', () => {
    const ours = finalizationDensity(BOTH_HALVES, 'ours');
    const conceded = finalizationDensity(BOTH_HALVES, 'conceded');
    expect(ours.reduce((sum, point) => sum + point.n, 0)).toBe(4);
    expect(conceded.reduce((sum, point) => sum + point.n, 0)).toBe(3);
    expect(ours.every((point) => point.y < 220)).toBe(true);
  });

  it('conta as 8 finalizações com zona, inclusive os 2 gols e a trave', () => {
    const oito: ShotHeatSource[] = [
      { type: 'goal', period: '1T', shotOriginZone: 'AREA_ADV' },
      { action: 'goal', period: '1T', shotOriginZone: 'ENTRE_ADV' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'FAIXA_AT' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'LAT_AT_DIR' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'LAT_AT_ESQ' },
      { action: 'shotOff', period: '1T', shotOriginZone: 'CENTRO' },
      { action: 'shotOff', period: '1T', shotOriginZone: 'FAIXA_DF' },
      { action: 'shotPost', period: '1T', shotOriginZone: 'ENTRE_DEF' },
    ];
    const ours = aggregateFinalizationHeat(oito, 'ours');
    expect(heatCellTotal(ours)).toBe(8);
    expect(ours[heatCellForOrigin('AREA_ADV')]).toBeGreaterThan(0);
    expect(finalizationDensity(oito, 'ours').reduce((sum, point) => sum + point.n, 0)).toBe(8);
  });

  it('no 2º tempo a área adversária e a lateral direita de ataque ficam na metade de ataque', () => {
    const segundo: ShotHeatSource[] = [
      { action: 'goal', period: '2T', shotOriginZone: 'AREA_ADV' },
      { action: 'shotOn', period: '2T', shotOriginZone: 'LAT_AT_DIR' },
    ];
    const ours = aggregateFinalizationHeat(segundo, 'ours');
    expect(ours[heatCellForOrigin('AREA_ADV')]).toBe(1);
    expect(ours[heatCellForOrigin('LAT_AT_DIR')]).toBe(1);
    expect(ours[heatCellForOrigin('AREA_DEF')]).toBe(0);
    expect(ours[heatCellForOrigin('LAT_DF_DIR')]).toBe(0);
    expect(heatCellTotal(ours)).toBe(2);
    const points = finalizationDensity(segundo, 'ours');
    expect(points.reduce((sum, point) => sum + point.n, 0)).toBe(2);
    expect(points.every((point) => point.y < 200)).toBe(true);
  });

  it('contínuo, zonas e a lista das 8 finalizações somam o mesmo, com círculo central', () => {
    const oito: ShotHeatSource[] = [
      { action: 'goal', period: '1T', shotOriginZone: 'AREA_ADV' },
      { action: 'goal', period: '2T', shotOriginZone: 'AREA_ADV' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'FAIXA_AT' },
      { action: 'shotOn', period: '2T', shotOriginZone: 'LAT_AT_DIR' },
      { action: 'shotOn', period: '1T', shotOriginZone: 'LAT_AT_ESQ' },
      { action: 'shotOff', period: '1T', shotOriginZone: 'CENTRO' },
      { action: 'shotOff', period: '2T', shotOriginZone: 'FAIXA_DF' },
      { action: 'shotPost', period: '1T', shotOriginZone: 'ENTRE_DEF' },
    ];
    const zones = heatCellTotal(aggregateFinalizationHeat(oito, 'ours'));
    const continuous = finalizationDensity(oito, 'ours').reduce((sum, point) => sum + point.n, 0);
    expect(zones).toBe(8);
    expect(continuous).toBe(8);
    expect(finalizationDensity(oito, 'ours').some((point) => point.x === 100 && point.y === 200 && point.n === 1)).toBe(true);
  });
});
