import React from 'react';
import { FOUNDER, SPORT } from '../content';

export const Fundador: React.FC = () => (
  <section className="s21-section" aria-labelledby="fundador-title">
    <div className="s21-wrap">
      <p className="s21-label" style={{ marginBottom: 40 }}>
        <strong id="fundador-title">Feito por treinador de {SPORT}</strong>
      </p>
      <figure className="s21-founder">
        <div className="s21-founder__photo">
          {FOUNDER.photo ? (
            <img src={FOUNDER.photo} alt={FOUNDER.name} width={680} height={850} loading="lazy" />
          ) : (
            <span className="s21-founder__initials" aria-hidden="true">
              {FOUNDER.initials}
            </span>
          )}
        </div>
        <div>
          <blockquote>{FOUNDER.quote}</blockquote>
          <figcaption>
            <strong>{FOUNDER.name}</strong>
            <span>{FOUNDER.role}</span>
          </figcaption>
          {FOUNDER.approved ? null : <span className="s21-draft">Rascunho · aguardando foto e texto do Bruno</span>}
        </div>
      </figure>
    </div>
  </section>
);
