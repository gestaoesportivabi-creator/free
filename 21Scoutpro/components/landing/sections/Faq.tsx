import React, { useState } from 'react';
import { FAQS } from '../content';
import { SignupLink } from '../shared/Cta';
import type { GoToSignup } from '../types';

export const Faq: React.FC<{ goToSignup: GoToSignup }> = ({ goToSignup }) => {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="s21-section" aria-labelledby="faq-title">
      <div className="s21-wrap s21-faq">
        <div className="s21-section__head" style={{ alignContent: 'start' }}>
          <p className="s21-label">
            <strong>Dúvidas</strong>
          </p>
          <h2 id="faq-title" className="s21-h2">
            Antes de começar
          </h2>
          <div style={{ marginTop: 12 }}>
            <SignupLink where="faq" goToSignup={goToSignup} label="Ver por dentro no teste" />
          </div>
        </div>

        <div className="s21-faq__list">
          {FAQS.map((item, idx) => {
            const isOpen = open === idx;
            const id = `faq-${idx}`;
            return (
              <div key={item.q} className="s21-faq__item">
                <h3 style={{ fontSize: 'inherit', fontWeight: 'inherit' }}>
                  <button
                    type="button"
                    className="s21-faq__q"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => setOpen(isOpen ? null : idx)}
                  >
                    {item.q}
                    <span className="s21-faq__icon" aria-hidden="true" />
                  </button>
                </h3>
                <div id={id} className="s21-faq__a" data-open={isOpen} aria-hidden={!isOpen}>
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
