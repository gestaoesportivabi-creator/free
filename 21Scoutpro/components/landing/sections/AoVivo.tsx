import React, { useEffect, useState } from 'react';
import { prefersReducedMotion, useInView } from '../useInView';
import { SignupLink } from '../shared/Cta';
import type { GoToSignup } from '../types';

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Cronômetro do rótulo: começa a correr quando a seção aparece, como no produto. */
function useMatchClock(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running || prefersReducedMotion()) return;
    const id = window.setInterval(() => setSeconds((s) => (s + 1) % 1200), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return formatClock(seconds);
}

export const AoVivo: React.FC<{ goToSignup: GoToSignup }> = ({ goToSignup }) => {
  const [ref, inView] = useInView<HTMLElement>(0.3);
  const clock = useMatchClock(inView);

  return (
    <section id="como-funciona" ref={ref} className="s21-section" aria-labelledby="ao-vivo-title">
      <div className="s21-wrap">
        <div className="s21-section__head s21-section__head--split">
          <p className="s21-label">
            <span className="s21-live-dot" aria-hidden="true" />
            <strong>Durante o jogo</strong> · 1T <span aria-hidden="true">{clock}</span>
          </p>
          <h2 id="ao-vivo-title" className="s21-h2">
            Um toque por lance. Do banco.
          </h2>
          <p className="s21-lead">
            Cronômetro oficial com períodos, 12 tipos de lance e salvamento contínuo. Uma pessoa registra o
            jogo inteiro sem tirar o olho da quadra.
          </p>
        </div>
      </div>

      <figure className="s21-bleed s21-detail">
        <img
          src="/landing/coleta-detalhe-1440.webp"
          srcSet="/landing/coleta-detalhe-828.webp 828w, /landing/coleta-detalhe-1440.webp 1440w"
          sizes="100vw"
          width={1440}
          height={441}
          loading="lazy"
          decoding="async"
          alt="Botoeira da coleta ao vivo: sem posse, gol, com posse, falta, escanteio, passe, chute, pênalti, lateral e cartões em volta do cronômetro"
        />
      </figure>

      <div className="s21-wrap">
        <dl className="s21-facts">
          <div>
            <dt>12</dt>
            <dd>
              <strong>tipos de lance</strong>
              Gol, finalização, falta, desarme, defesa, cartão e mais.
            </dd>
          </div>
          <div>
            <dt>1</dt>
            <dd>
              <strong>pessoa basta</strong>
              Feito para quem coleta sozinho, com o jogo rolando.
            </dd>
          </div>
          <div>
            <dt>0</dt>
            <dd>
              <strong>digitação depois</strong>
              Ou lance pela súmula, se preferir. Alimenta os mesmos números.
            </dd>
          </div>
        </dl>
        <div className="s21-section__cta">
          <SignupLink where="ao-vivo" goToSignup={goToSignup} label="Coletar o próximo jogo" />
        </div>
      </div>
    </section>
  );
};
