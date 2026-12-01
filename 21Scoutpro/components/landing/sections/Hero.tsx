import React from 'react';
import { HERO } from '../content';
import { Guarantee, SignupCta } from '../shared/Cta';
import { scrollToSection } from '../shared/scroll';
import type { GoToSignup } from '../types';

export const Hero: React.FC<{ goToSignup: GoToSignup }> = ({ goToSignup }) => (
  <header className="s21-hero">
    <div className="s21-wrap">
      <p className="s21-display s21-hero__brand" aria-hidden="true">
        Scout<span>21</span>
      </p>

      <div className="s21-hero__grid">
        <h1>{HERO.title}</h1>
        <div className="s21-hero__side">
          <p className="s21-lead">{HERO.support}</p>
          <div className="s21-hero__ctas">
            <SignupCta where="hero" goToSignup={goToSignup} />
            <a
              href="#como-funciona"
              className="s21-link"
              onClick={(e) => scrollToSection(e, '#como-funciona')}
            >
              {HERO.secondary}
            </a>
          </div>
          <Guarantee />
        </div>
      </div>
    </div>

    {/* Mobile: layout retrato real da coleta, para relógio e botões continuarem legíveis em 390px. */}
    <picture className="s21-hero__media">
      <source media="(max-width: 899px)" srcSet="/landing/hero-grade-retrato-712.webp" width={712} height={250} />
      <img
        src="/landing/hero-grade-1440.webp"
        srcSet="/landing/hero-grade-1440.webp 1440w, /landing/hero-grade-2200.webp 2200w"
        sizes="100vw"
        width={1440}
        height={431}
        alt="Tela real de coleta ao vivo do SCOUT21: cronômetro do jogo e botões de Gol, Sem posse, Com posse, falta, escanteio, passe e chute"
        decoding="async"
        {...{ fetchpriority: 'high' }}
      />
    </picture>
  </header>
);
