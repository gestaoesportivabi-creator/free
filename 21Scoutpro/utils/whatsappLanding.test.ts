/**
 * @vitest-environment happy-dom
 */
import { afterEach, describe, expect, it } from 'vitest';
import { shouldBootPublicApp } from '../publicBoot';
import { isKnownAppPath, seoForPath } from './seo';
import { cleanPathname } from '../cleanPath';
import {
  WHATSAPP_LANDING_IDENTIFIER,
  WHATSAPP_LANDING_MESSAGE,
  WHATSAPP_LANDING_NUMBER,
  WHATSAPP_LANDING_PATH,
  buildWhatsAppLandingHref,
  buildWhatsAppLandingMessage,
  captureWhatsAppLandingUtm,
  encodeWhatsAppText,
  readUtmFromSearch,
  resolveWhatsAppLandingState,
} from './whatsappLanding';
import { trackConversationStartedIfConfirmed, trackWhatsAppLandingEvent } from './whatsappLandingAnalytics';
import {
  DEMO_QUESTIONS,
  EXAMPLE_CLIP,
  EXAMPLE_MATCH,
  FAQ_ITEMS,
  MEETING_PLAYS,
  OTHER_ANALYSES,
  PHONE_DEMO_STEPS,
  TRAINING_NOTE,
  TRAINING_PLAN,
} from '../components/whatsappLanding/exampleData';

afterEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe('módulo centralizado da landing /whatsapp', () => {
  it('número, mensagem e identificador batem com a ordem', () => {
    expect(WHATSAPP_LANDING_PATH).toBe('/whatsapp');
    expect(WHATSAPP_LANDING_NUMBER).toBe('554185354337');
    expect(WHATSAPP_LANDING_IDENTIFIER).toBe('[SCOUT21-INICIO-V1]');
    expect(WHATSAPP_LANDING_MESSAGE).toContain(WHATSAPP_LANDING_IDENTIFIER);
    expect(WHATSAPP_LANDING_MESSAGE.startsWith('Olá! Quero experimentar o Scout21')).toBe(true);
  });

  it('codifica a mensagem com quebra de linha e o identificador', () => {
    const encoded = encodeWhatsAppText(WHATSAPP_LANDING_MESSAGE);
    expect(encoded).toContain('%0A%0A');
    expect(encoded).toContain(encodeURIComponent(WHATSAPP_LANDING_IDENTIFIER));
    expect(decodeURIComponent(encoded)).toBe(WHATSAPP_LANDING_MESSAGE);
  });

  it('não gera link real no estado padrão', () => {
    const resolved = resolveWhatsAppLandingState({});
    expect(resolved.state).toBe('demo');
    expect(resolved.canOpenRealConversation).toBe(false);
    expect(
      buildWhatsAppLandingHref({
        linkEnabled: resolved.linkEnabled,
        canOpenRealConversation: resolved.canOpenRealConversation,
      }),
    ).toBeNull();
  });

  it('query visual não autoriza envio real', () => {
    const resolved = resolveWhatsAppLandingState({
      server: { state: 'demo', authorized: false, linkEnabled: false },
      visualState: 'active',
    });
    expect(resolved.state).toBe('demo');
    expect(resolved.canOpenRealConversation).toBe(false);
  });

  it('testing e active sem autorização do servidor caem em demo', () => {
    expect(resolveWhatsAppLandingState({ server: { state: 'testing', authorized: false } }).state).toBe(
      'demo',
    );
    expect(resolveWhatsAppLandingState({ server: { state: 'active', authorized: false } }).state).toBe(
      'demo',
    );
  });

  it('só monta wa.me com autorização, link ligado e estado testing ou active', () => {
    const resolved = resolveWhatsAppLandingState({
      server: {
        state: 'active',
        authorized: true,
        linkEnabled: true,
        number: WHATSAPP_LANDING_NUMBER,
      },
    });
    expect(resolved.canOpenRealConversation).toBe(true);
    const href = buildWhatsAppLandingHref({
      number: resolved.number,
      utm: { utm_source: 'ads', utm_medium: 'cpc' },
      linkEnabled: resolved.linkEnabled,
      canOpenRealConversation: resolved.canOpenRealConversation,
    });
    expect(href).toMatch(/^https:\/\/wa\.me\/554185354337\?text=/);
    expect(href).toContain(encodeURIComponent('[SCOUT21-INICIO-V1]'));
  });

  it('lê e persiste UTM', () => {
    const utm = readUtmFromSearch(
      '?utm_source=instagram&utm_medium=social&utm_campaign=lancamento&utm_content=hero&utm_term=futsal',
    );
    expect(utm).toEqual({
      utm_source: 'instagram',
      utm_medium: 'social',
      utm_campaign: 'lancamento',
      utm_content: 'hero',
      utm_term: 'futsal',
    });
    window.history.replaceState({}, '', '/whatsapp?utm_source=instagram&utm_campaign=lancamento');
    expect(captureWhatsAppLandingUtm()).toEqual({
      utm_source: 'instagram',
      utm_campaign: 'lancamento',
    });
    window.history.replaceState({}, '', '/whatsapp');
    expect(captureWhatsAppLandingUtm().utm_source).toBe('instagram');
    expect(buildWhatsAppLandingMessage(utm)).toContain(
      'utm_source=instagram&utm_medium=social&utm_campaign=lancamento&utm_content=hero&utm_term=futsal',
    );
  });
});

describe('rotas e SEO da landing /whatsapp', () => {
  it('boot público, SEO conhecido e caminho limpo', () => {
    window.history.replaceState({}, '', '/whatsapp');
    expect(shouldBootPublicApp()).toBe(true);
    expect(isKnownAppPath('/whatsapp')).toBe(true);
    expect(seoForPath('/whatsapp')?.path).toBe('/whatsapp');
    expect(seoForPath('/whatsapp')?.robots).toMatch(/index/);
    expect(seoForPath('/whatsapp')?.title).toBe('Análise experimental — Time A 0 × 3 Time B | SCOUT21');
    expect(cleanPathname('/whatsapp.')).toBe('/whatsapp');
  });

  it('landing principal e login continuam no shell público', () => {
    window.history.replaceState({}, '', '/');
    expect(shouldBootPublicApp()).toBe(true);
    window.history.replaceState({}, '', '/login');
    expect(shouldBootPublicApp()).toBe(true);
    expect(seoForPath('/')).toBeNull();
  });
});

describe('analytics e FAQ', () => {
  it('clique não dispara conversation_started', () => {
    window.localStorage.setItem('scout21_consent_v1', 'granted');
    expect(trackWhatsAppLandingEvent('scout_whatsapp_cta_click', { where: 'hero' })).toBe(true);
    expect(trackConversationStartedIfConfirmed({ backendConfirmed: false })).toBe(false);
    expect(
      trackWhatsAppLandingEvent('scout_whatsapp_conversation_started', { backend_confirmed: false }),
    ).toBe(false);
  });

  it('sem consentimento não envia evento', () => {
    window.localStorage.setItem('scout21_consent_v1', 'denied');
    expect(trackWhatsAppLandingEvent('scout_whatsapp_cta_click', { where: 'hero' })).toBe(false);
  });

  it('FAQ tem as 11 perguntas e não inventa prazo, preço ou franquia', () => {
    expect(FAQ_ITEMS).toHaveLength(11);
    expect(FAQ_ITEMS.map((item) => item.q)).toEqual([
      'Preciso instalar algum aplicativo?',
      'Posso enviar um link do YouTube?',
      'Posso analisar jogos dos adversários?',
      'Preciso ter uma conta?',
      'Como recebo o relatório?',
      'Posso conversar sobre o jogo depois?',
      'Como funciona a integração com o Scout21?',
      'Quanto tempo demora uma análise?',
      'Posso utilizar com categorias de base?',
      'Como meus dados são protegidos?',
      'Existe um período de experimentação?',
    ]);
    const blob = FAQ_ITEMS.map((item) => `${item.q} ${item.a}`).join(' ');
    expect(blob).toMatch(/as condições aparecem no atendimento/i);
    expect(blob).not.toMatch(/R\$\s*\d/);
    expect(blob).not.toMatch(/\b7 dias\b/);
    expect(blob).not.toMatch(/\b30 dias\b/);
    expect(FAQ_ITEMS.some((item) => 'pending' in item && item.pending)).toBe(true);
  });

  it('demonstração usa as perguntas pedidas', () => {
    expect(DEMO_QUESTIONS.map((item) => item.q)).toEqual([
      'Onde estamos errando defensivamente?',
      'Qual foi o momento decisivo?',
      'Como melhorar nossa saída de pressão?',
      'O que treinar amanhã?',
      'Tenho apenas oito jogadores, como adaptar?',
      'Estamos evoluindo nos últimos jogos?',
    ]);
    expect(DEMO_QUESTIONS.every((item) => item.a.startsWith('Demonstração:'))).toBe(true);
  });

  it('exemplo anonimizado usa Time A e Time B e o quadro do lance', () => {
    expect(EXAMPLE_MATCH.title).toBe('ANÁLISE EXPERIMENTAL — TIME A 0 × 3 TIME B');
    expect(EXAMPLE_MATCH.home).toBe('Time A');
    expect(EXAMPLE_MATCH.away).toBe('Time B');
    expect(EXAMPLE_CLIP.label).toBe('lance em vídeo, horário 1:28:39');
    expect(MEETING_PLAYS).toHaveLength(10);
    expect(PHONE_DEMO_STEPS).toHaveLength(6);
    expect(PHONE_DEMO_STEPS[0].text).toBe('Envio do link do jogo.');
    const analyses = OTHER_ANALYSES.flatMap((block) => block.lines).join(' ');
    expect(analyses).toContain('um jogador do Time B bloqueia o chute de A2');
    expect(analyses).not.toContain('um jogador do Time A bloqueia');
    expect(TRAINING_NOTE).toMatch(/sugestões de treino/);
    expect(TRAINING_PLAN.every((item) => item.exercise.length > 40 && item.measure.length > 20)).toBe(true);
  });
});
