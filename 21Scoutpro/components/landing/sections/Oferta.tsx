import React from 'react';
import { track } from '../../../utils/analytics';
import { JP7_PATH } from '../../../utils/jacksonPollock7';
import { INCLUDED, PRICE } from '../content';
import { Guarantee, SignupCta } from '../shared/Cta';
import type { GoToSignup } from '../types';

const STEPS = [
  { title: 'Crie a conta', desc: 'Um minuto. Nome, e-mail e senha.' },
  { title: 'Cadastre o elenco', desc: 'Cole da planilha ou comece com dados de exemplo.' },
  { title: 'Colete o próximo jogo', desc: 'Ao vivo do banco ou pela súmula depois.' },
] as const;

export const Oferta: React.FC<{ goToSignup: GoToSignup }> = ({ goToSignup }) => (
  <section id="teste" className="s21-section" aria-labelledby="teste-title">
    <div className="s21-wrap">
      <p className="s21-label" style={{ marginBottom: 28 }}>
        <strong>Teste grátis</strong>
      </p>
      <h2 id="teste-title" className="s21-display s21-offer__title">
        30 dias.
        <span>Produto inteiro.</span>
        Sem cartão.
      </h2>

      <ol className="s21-steps">
        {STEPS.map((step, i) => (
          <li key={step.title}>
            <b>0{i + 1}</b>
            <div>
              <strong>{step.title}</strong>
              <span>{step.desc}</span>
            </div>
          </li>
        ))}
      </ol>

      <div className="s21-offer__close">
        <p>
          <strong>No dia 31, nada é cobrado.</strong>{' '}
          {PRICE
            ? `Para continuar, o plano custa ${PRICE.monthly}. ${PRICE.note}`
            : 'Se não assinar, a conta fica em modo leitura: tudo o que você registrou continua lá para consultar e exportar.'}
        </p>
        <div style={{ display: 'grid', gap: 14 }}>
          <SignupCta where="secao-teste-gratis" goToSignup={goToSignup} />
          <Guarantee />
        </div>
      </div>

      <div className="s21-included">
        <p className="s21-label">
          <strong>Tudo incluído no teste</strong>
        </p>
        <div className="s21-included__grid">
          {INCLUDED.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.items.map((item) =>
                  item.startsWith('Avaliação física') ? (
                    <li key={item}>
                      <a href={JP7_PATH} onClick={() => track('cta_calculator_jp7_click', { where: 'incluido' })}>
                        {item}
                      </a>
                    </li>
                  ) : (
                    <li key={item}>{item}</li>
                  )
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);
