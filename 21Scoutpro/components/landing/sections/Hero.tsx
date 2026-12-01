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

    <div className="s21-hero__media">
      <img
        src="/landing/coleta-1440.webp"
        srcSet="/landing/coleta-828.webp 828w, /landing/coleta-1440.webp 1440w, /landing/coleta-2200.webp 2200w"
        sizes="(min-width: 900px) 100vw, 180vw"
        width={1440}
        height={810}
        alt="Tela real de coleta ao vivo do SCOUT21: placar, cronômetro do primeiro tempo e botões de gol, falta, escanteio, passe e chute"
        decoding="async"
        {...{ fetchpriority: 'high' }}
      />
    </div>
  </header>
);
