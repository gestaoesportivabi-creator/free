import React from 'react';
import { SignupLink } from '../shared/Cta';
import type { GoToSignup } from '../types';

export const PosJogo: React.FC<{ goToSignup: GoToSignup }> = ({ goToSignup }) => (
  <section className="s21-section" aria-labelledby="pos-jogo-title">
    <div className="s21-wrap">
      <div className="s21-section__head s21-section__head--split">
        <p className="s21-label">
          <strong>Depois do apito</strong> · Pós-jogo
        </p>
        <h2 id="pos-jogo-title" className="s21-h2">
          O ranking sai antes do vestiário.
        </h2>
        <p className="s21-lead">
          Os lances viram scout coletivo, scout individual e ranking por estatística na hora. Relatório em PDF
          para a diretoria. E um assistente que responde sobre o seu elenco.
        </p>
      </div>
    </div>

    <figure className="s21-bleed s21-ranking">
      <picture>
        <source media="(max-width: 899px)" srcSet="/landing/ranking-recorte-828.webp" width={828} height={540} />
        <img
          src="/landing/ranking-1440.webp"
          srcSet="/landing/ranking-1440.webp 1440w, /landing/ranking-2200.webp 2200w"
          sizes="100vw"
          width={1440}
          height={900}
          loading="lazy"
          decoding="async"
          alt="Tela real de ranking do SCOUT21: os oito artilheiros com foto e a tabela de gols por atleta, posição e jogos"
        />
      </picture>
    </figure>

    <div className="s21-wrap">
      <p className="s21-caption">Tela real do produto com elenco de demonstração.</p>
      <div className="s21-section__cta">
        <SignupLink where="pos-jogo" goToSignup={goToSignup} label="Ver o ranking do meu time" />
      </div>
    </div>
  </section>
);
