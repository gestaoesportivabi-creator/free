import React, { useState } from 'react';
import { track } from '../../../utils/analytics';
import { WHATSAPP_CLUB } from '../content';
import { Guarantee, SignupCta } from '../shared/Cta';
import type { GoToSignup } from '../types';

function readUtm(): Record<string, string> {
  try {
    const sp = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((k) => {
      const v = sp.get(k);
      if (v) out[k] = v;
    });
    return out;
  } catch {
    return {};
  }
}

/** Captação de clube (várias equipes). Grava em /api/leads, que exige nome + e-mail. */
const ClubLeadForm: React.FC = () => {
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    setStatus('sending');
    track('contact_form_submit', { source: 'landing' });
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          message: 'Plano para clube (homepage)',
          source: 'landing',
          lang: 'pt-BR',
          ua: navigator.userAgent,
          ...readUtm(),
        }),
      });
    } catch {
      /* o backend loga e devolve 202 em falha de banco; rede fora não deve travar o UX */
    }
    setStatus('done');
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="s21-lead-form">
      <div>
        <h3>Clube com várias equipes?</h3>
        <p>
          Deixe o contato e a gente chama no WhatsApp. Ou{' '}
          <a
            href={WHATSAPP_CLUB}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('cta_whatsapp_click', { where: 'plano-clube' })}
            style={{ color: 'var(--cyan)', textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            fale direto
          </a>
          .
        </p>
      </div>
      {status === 'done' ? (
        <p role="status" style={{ alignSelf: 'center' }}>
          Recebido. Em até 24h a gente entra em contato.
        </p>
      ) : (
        <form onSubmit={submit}>
          <div className="s21-field">
            <label htmlFor="lead-name">Nome</label>
            <input id="lead-name" required autoComplete="name" value={form.name} onChange={set('name')} />
          </div>
          <div className="s21-field">
            <label htmlFor="lead-email">E-mail</label>
            <input id="lead-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
          </div>
          <div className="s21-field">
            <label htmlFor="lead-phone">WhatsApp</label>
            <input
              id="lead-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="(48) 99999-9999"
              value={form.phone}
              onChange={set('phone')}
            />
          </div>
          <button type="submit" className="s21-btn-ghost" disabled={status === 'sending'}>
            {status === 'sending' ? 'Enviando…' : 'Quero falar'}
          </button>
        </form>
      )}
    </div>
  );
};

export const Fechamento: React.FC<{ goToSignup: GoToSignup; closeRef: React.Ref<HTMLElement> }> = ({
  goToSignup,
  closeRef,
}) => (
  <section ref={closeRef} className="s21-close" aria-labelledby="close-title">
    <div className="s21-wrap">
      <p className="s21-display s21-close__brand" aria-hidden="true">
        Scout21
      </p>
      <div className="s21-close__body">
        <h2 id="close-title" className="s21-h2">
          Seu próximo jogo já pode ter scout.
        </h2>
        <div style={{ display: 'grid', gap: 14 }}>
          <SignupCta where="cta-final" goToSignup={goToSignup} />
          <Guarantee />
        </div>
      </div>
      <ClubLeadForm />
    </div>
  </section>
);
