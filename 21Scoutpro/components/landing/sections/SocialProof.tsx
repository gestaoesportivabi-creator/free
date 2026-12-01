import React from 'react';
import { useInView } from '../useInView';

/**
 * Early social proof — specific, honest, placed for conversion (right after trust strip).
 */
export const SocialProof: React.FC = () => {
  const [ref, inView] = useInView();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`py-14 md:py-16 px-4 md:px-8 bg-black transition-all duration-700 ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      }`}
    >
      <div className="max-w-4xl mx-auto">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#00f0ff] mb-6">
          Em campo
        </p>
        <blockquote className="landing-body-medium text-xl md:text-2xl text-zinc-100 leading-relaxed">
          “Antes a gente anotava no papel e perdia o jogo no intervalo. Com o SCOUT21 a coleta
          acompanha o cronômetro — no pós-jogo o ranking já está pronto para a conversa com o elenco.”
        </blockquote>
        <div className="mt-6 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
          <span className="font-bold text-white">Treinador beta</span>
          <span className="text-sm text-zinc-500">Futsal adulto — Santa Catarina</span>
        </div>
      </div>
    </section>
  );
};
