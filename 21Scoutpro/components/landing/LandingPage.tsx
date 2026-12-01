import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { track } from '../../utils/analytics';
import { whenTailwindReady } from '../../utils/tailwindReady';
import type { GoToSignup, LandingPageProps } from './types';
import { FAQS } from './content';
import { Nav } from './sections/Nav';
import { Hero } from './sections/Hero';
import { AoVivo } from './sections/AoVivo';
import { PosJogo } from './sections/PosJogo';
import { Fundador } from './sections/Fundador';
import { AntesDoTreino } from './sections/AntesDoTreino';
import { Oferta } from './sections/Oferta';
import { Faq } from './sections/Faq';
import { Fechamento } from './sections/Fechamento';
import { Footer } from './sections/Footer';
import { StickyCta } from './sections/StickyCta';
import { LANDING_SHELL_ID } from './LandingShell';
import './landing.css';

/** Mesma URL que o index.html pré-carrega na rota `/`. */
export const LANDING_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,100..125,400..900;1,100..125,700..900&display=swap';

const FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

function ensureFont() {
  if (document.querySelector(`link[href="${LANDING_FONT_HREF}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = LANDING_FONT_HREF;
  document.head.appendChild(link);
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGoToLogin, onGoToSignup, onGoToCalculator }) => {
  const closeRef = useRef<HTMLElement>(null);
  const [fromShell] = useState(() => !!document.getElementById(LANDING_SHELL_ID));

  // Antes do paint: a dobra do React substitui a do shell no mesmo frame.
  useLayoutEffect(() => {
    document.getElementById(LANDING_SHELL_ID)?.remove();
  }, []);

  useEffect(() => {
    ensureFont();
    document.title = 'SCOUT21 — Scout ao vivo e gestão de elenco para futsal';
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'Scout ao vivo do banco, ranking pós-jogo e elenco monitorado pelo Telegram (carga, PSE, sono, ACWR). Feito para o futsal. Teste 30 dias sem cartão.'
      );

    const scriptId = 'scout21-faq-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(FAQ_JSON_LD);
    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, []);

  const goToSignup: GoToSignup = (where) => (event) => {
    if (!onGoToSignup) return;
    event.preventDefault();
    track('cta_signup_click', { where });
    void whenTailwindReady().then(onGoToSignup);
  };

  const trackLogin = (where: string) => {
    track('cta_login_click', { where });
    if (onGoToLogin) void whenTailwindReady().then(onGoToLogin);
  };

  const goToCalculator = (where: string) => (event: React.MouseEvent) => {
    event.preventDefault();
    track('cta_calculator_jp7_click', { where });
    if (onGoToCalculator) void whenTailwindReady().then(onGoToCalculator);
    else window.location.assign('/calculadoras/jackson-pollock-7-dobras');
  };

  return (
    <div className={fromShell ? 's21 s21--from-shell' : 's21'}>
      <Nav goToSignup={goToSignup} trackLogin={trackLogin} />
      <main>
        <Hero goToSignup={goToSignup} />
        <AoVivo goToSignup={goToSignup} />
        <PosJogo goToSignup={goToSignup} />
        <Fundador />
        <AntesDoTreino goToSignup={goToSignup} />
        <Oferta goToSignup={goToSignup} />
        <Faq goToSignup={goToSignup} />
        <Fechamento goToSignup={goToSignup} closeRef={closeRef} />
      </main>
      <Footer trackLogin={trackLogin} goToCalculator={goToCalculator} />
      <StickyCta goToSignup={goToSignup} closeEl={closeRef} />
    </div>
  );
};

export default LandingPage;
