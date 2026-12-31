import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  conversationConfirmationUnavailable,
  readWhatsAppLandingStatus,
} from '../src/services/whatsappLandingStatus';

describe('status da landing /whatsapp', () => {
  it('padrão demo, link desligado, sem autorização', () => {
    const status = readWhatsAppLandingStatus({});
    assert.equal(status.state, 'demo');
    assert.equal(status.authorized, false);
    assert.equal(status.linkEnabled, false);
    assert.equal(status.number, '554185354337');
    assert.equal(status.identifier, '[SCOUT21-INICIO-V1]');
    assert.equal(status.conversationConfirmation, 'unavailable');
  });

  it('active sem autorização do servidor volta para demo', () => {
    const status = readWhatsAppLandingStatus({
      WHATSAPP_LANDING_STATE: 'active',
      WHATSAPP_LANDING_LINK_ENABLED: '1',
    });
    assert.equal(status.state, 'demo');
    assert.equal(status.linkEnabled, false);
  });

  it('active com autorização e flag liga o link', () => {
    const status = readWhatsAppLandingStatus({
      WHATSAPP_LANDING_STATE: 'active',
      WHATSAPP_LANDING_SERVER_AUTH: '1',
      WHATSAPP_LANDING_LINK_ENABLED: '1',
    });
    assert.equal(status.state, 'active');
    assert.equal(status.authorized, true);
    assert.equal(status.linkEnabled, true);
  });

  it('confirmação de conversa permanece indisponível', () => {
    const confirmation = conversationConfirmationUnavailable();
    assert.equal(confirmation.confirmed, false);
    assert.equal(confirmation.conversation_started, false);
  });
});

it('guided-v8 apenas no domínio oficial e sem bloqueio explícito', () => {
  const prod = { VERCEL_ENV: 'production', SCOUT21_WA_RELEASE: 'guided-v8' };
  const domain = 'scout21.com.br';
  assert.equal(readWhatsAppLandingStatus(prod, domain).linkEnabled, true);
  assert.equal(readWhatsAppLandingStatus({}, domain).linkEnabled, true);
  assert.equal(readWhatsAppLandingStatus(prod, 'scout21.com.br.example.org').linkEnabled, false);
  assert.equal(readWhatsAppLandingStatus(prod, 'preview.vercel.app').linkEnabled, false);
  assert.equal(readWhatsAppLandingStatus(prod).linkEnabled, false);
  for (const env of [
    { ...prod, SCOUT21_WA_RELEASE: 'off' }, { ...prod, VERCEL_ENV: 'preview' },
    { ...prod, WHATSAPP_LANDING_STATE: 'maintenance' },
    { ...prod, WHATSAPP_LANDING_LINK_ENABLED: '0' },
    { ...prod, WHATSAPP_LANDING_SERVER_AUTH: '0' },
  ]) assert.equal(readWhatsAppLandingStatus(env, domain).linkEnabled, false);
});
