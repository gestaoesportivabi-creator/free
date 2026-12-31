import { describe, expect, it } from 'vitest';
import {
  anotacaoDoJogo,
  jogosRevisaoSinteticos,
  jogoTemColeta,
  motivoLabel,
  proporPublicacao,
  rotuloRastreio,
  rotuloStatusLance,
} from './whatsappReview';

const CLOCK = {
  currentTimeSeconds: 120,
  period: '1T',
  state: 'PRIMEIRO_TEMPO',
  isRunning: true,
  firstHalfLocked: false,
};

const ANOTACAO = {
  app: {
    lineup: {
      possessionSecondsWith: 10,
      possessionSecondsWithout: 30,
    },
    estatisticas: null,
  },
};

const ACEITO = {
  status: 'aceito' as const,
  cor_confirmada: true,
  placar_confirmado: true,
};

describe('portão de revisão do WhatsApp', () => {
  it('sem revisão humana não publica e não grava banco', () => {
    const proposta = proporPublicacao(ANOTACAO, {}, { status: 'pendente' });
    expect(proposta.permitido).toBe(false);
    expect(proposta.motivos).toContain('revisao_humana_pendente');
    expect(proposta.gravar_banco).toBe(false);
    expect(proposta.lineup_proposto).toBeNull();
    expect(proposta.passes_publicados).toBe(false);
  });

  it('sem cor confirmada não publica', () => {
    const proposta = proporPublicacao(ANOTACAO, {}, { status: 'aceito', cor_confirmada: false, placar_confirmado: true });
    expect(proposta.permitido).toBe(false);
    expect(proposta.motivos).toContain('cor_do_time_nao_confirmada');
  });

  it('jogo vazio aceito propõe posse no lineup', () => {
    const proposta = proporPublicacao(ANOTACAO, { id: 'j1', lineup: {} }, ACEITO);
    expect(proposta.permitido).toBe(true);
    expect(proposta.lineup_proposto?.possessionSecondsWith).toBe(10);
    expect(proposta.lineup_proposto?.possessionSecondsWithout).toBe(30);
    expect(proposta.lineup_proposto?.possessionSource).toBe('video');
    expect(proposta.lineup_proposto).not.toHaveProperty('possession_seconds_with');
    expect(proposta.estatisticas).toBeNull();
    expect(proposta.gravar_banco).toBe(false);
    expect(proposta.recria_coluna_posse).toBe(false);
  });

  it('coleta existente não é sobrescrita', () => {
    const jogo = {
      id: 'j2',
      lineup: { possessionSecondsWith: 70, possessionSecondsWithout: 30 },
    };
    expect(jogoTemColeta(jogo)).toBe(true);
    const proposta = proporPublicacao(ANOTACAO, jogo, ACEITO);
    expect(proposta.permitido).toBe(false);
    expect(proposta.motivos).toContain('coleta_existente_nao_sobrescreve');
    expect(proposta.lineup_proposto).toBeNull();
  });

  it('fita humana também bloqueia', () => {
    const proposta = proporPublicacao(
      ANOTACAO,
      { id: 'j3', post_match_event_log: [{ action: 'goal' }] },
      ACEITO,
    );
    expect(proposta.permitido).toBe(false);
    expect(proposta.motivos).toContain('coleta_existente_nao_sobrescreve');
  });

  it('clockSnapshot permanece no lineup proposto', () => {
    const jogo = { id: 'j4', lineup: { clockSnapshot: CLOCK, kickoffTime: '20:00' } };
    const proposta = proporPublicacao(ANOTACAO, jogo, ACEITO);
    expect(proposta.permitido).toBe(true);
    expect(proposta.lineup_proposto?.clockSnapshot).toEqual(CLOCK);
    expect(proposta.clockSnapshot_preservado).toEqual(CLOCK);
    expect(proposta.clockSnapshot_intocado).toBe(true);
    expect(proposta.lineup_proposto?.kickoffTime).toBe('20:00');
  });

  it('posse incompleta não vira zero', () => {
    const proposta = proporPublicacao(
      {
        app: {
          lineup: { possessionSecondsWith: null, possessionSecondsWithout: null },
          estatisticas: null,
        },
      },
      { id: 'j5' },
      ACEITO,
    );
    expect(proposta.permitido).toBe(false);
    expect(proposta.motivos).toContain('posse_incompleta');
  });

  it('gol pendente bloqueia publicação', () => {
    const proposta = proporPublicacao(ANOTACAO, { id: 'j6', lineup: {} }, ACEITO, [
      {
        id: 'g1',
        tempo: '00:41',
        tipo: 'gol',
        track_id: 1,
        numero_camisa: 7,
        atleta: null,
        confianca: 0.6,
        status: 'pendente',
      },
    ]);
    expect(proposta.permitido).toBe(false);
    expect(proposta.motivos).toContain('gol_pendente');
  });

  it('fixture sintética não é Joinville e o jogo B já tem coleta', () => {
    const jogos = jogosRevisaoSinteticos();
    expect(jogos.every((jogo) => jogo.sintetico && jogo.video_id.startsWith('fixture-'))).toBe(true);
    expect(JSON.stringify(jogos)).not.toMatch(/Joinville|Jaraguá/i);
    expect(jogoTemColeta(jogos[1].jogoAtual)).toBe(true);
    expect(anotacaoDoJogo(jogos[0]).app.lineup.possessionSecondsWith).toBe(10);
    expect(jogos[2].tracks).toEqual([]);
    expect(jogos[2].lances).toEqual([]);
  });

  it('rótulos de bloqueio, status e rastreio saem em português, sem código cru', () => {
    expect(motivoLabel('cor_do_time_nao_confirmada')).toMatch(/qual cor é a do seu time/i);
    expect(motivoLabel('posse_incompleta')).toMatch(/não vira zero/);
    expect(motivoLabel('posse_incompleta')).not.toMatch(/Posse incompleta não vira zero/);
    expect(motivoLabel('codigo_desconhecido_xyz')).not.toMatch(/codigo_desconhecido_xyz/);
    expect(motivoLabel('codigo_desconhecido_xyz')).toMatch(/impedimento/i);
    expect(rotuloStatusLance('pendente')).toBe('Pendente');
    expect(rotuloStatusLance('aceito')).toBe('Aceito');
    expect(rotuloRastreio(1, 'track-1')).toBe('Jogador no vídeo 1');
    expect(rotuloRastreio(null)).toBe('Jogador no vídeo não identificado');
  });
});
