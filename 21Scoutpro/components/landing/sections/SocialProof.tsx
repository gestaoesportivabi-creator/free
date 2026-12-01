import React from 'react';
import { useInView } from '../useInView';

/**
 * P0-3 — quantified / bold proof below the fold (honest claims only; no fake counts).
 */
const STATS = [
  { value: '1', label: 'técnico no banco', detail: 'coleta ao vivo solo' },
  { value: 'Sul', label: 'do Brasil', detail: 'comissões em campo' },
  { value: '30', label: 'dias grátis', detail: 'sem cartão no cadastro' },
  { value: '0', label: 'app do atleta', detail: 'responde no Telegram' },
] as const;

export const SocialProof: React.FC = () => {
  const [ref, inView] = useInView();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className={`py-16 md:py-20 px-4 md:px-8 bg-black border-b border-zinc-900 transition-all duration-700 ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      }`}
    >
      <div className="max-w-6xl mx-auto space-y-12 md:space-y-14">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#00f0ff] mb-4">
            Em campo
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-10">
            {STATS.map((stat) => (
              <div key={stat.label} className="min-w-0">
                <p className="landing-impact text-4xl md:text-5xl text-white leading-none">{stat.value}</p>
                <p className="mt-2 text-sm font-bold uppercase tracking-wide text-[#00f0ff]">{stat.label}</p>
                <p className="mt-1 text-xs text-zinc-500">{stat.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <figure className="max-w-3xl border-l-2 border-[#00f0ff]/60 pl-5 md:pl-6">
          <blockquote className="landing-body-medium text-lg md:text-xl text-zinc-100 leading-relaxed">
            “Antes a gente anotava no papel e perdia o jogo no intervalo. Com o SCOUT21 a coleta
            acompanha o cronômetro — no pós-jogo o ranking já está pronto para a conversa com o elenco.”
          </blockquote>
          <figcaption className="mt-5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
            <span className="font-bold text-white">Treinador beta</span>
            <span className="text-sm text-zinc-500">Futsal adulto — Santa Catarina</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
};
