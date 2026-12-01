import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ScreenshotFrame } from '../shared/ScreenshotFrame';
import { useInView } from '../useInView';

interface BeforeAfterProps {
  goToSignup: (where: string) => (e: React.MouseEvent) => void;
}

/**
 * P1-4 — one-screen before → after narrative with real product shots.
 */
export const BeforeAfter: React.FC<BeforeAfterProps> = ({ goToSignup }) => {
  const [ref, inView] = useInView(0.1);

  return (
    <section
      id="antes-depois"
      ref={ref as React.RefObject<HTMLElement>}
      className={`py-20 md:py-28 px-4 md:px-8 bg-zinc-950 border-y border-zinc-800 transition-all duration-700 ${
        inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      }`}
    >
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12 md:mb-16">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#00f0ff] mb-3">
            Antes → depois
          </p>
          <h2 className="landing-headline text-3xl md:text-5xl text-white leading-tight">
            Do papel no intervalo ao ranking pronto
          </h2>
          <p className="landing-body-medium mt-4 text-zinc-400 text-base md:text-lg">
            Troque a planilha paralela por prontidão e scout no mesmo lugar — no fim do jogo, a conversa
            com o elenco já tem números.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          <div className="space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Antes</p>
            <div className="rounded-xl border border-zinc-800 bg-black/80 p-6 md:p-8 space-y-4 min-h-[16rem]">
              <p className="font-mono text-sm text-zinc-500">planilha_jogo_final.xlsx</p>
              <ul className="space-y-3 text-sm text-zinc-400 leading-relaxed">
                <li>· Anotação no papel durante o jogo</li>
                <li>· Digitação depois — se sobrar tempo</li>
                <li>· Ranking “eu acho que foi o João”</li>
                <li>· Carga e sono em outro arquivo</li>
              </ul>
              <p className="text-xs text-zinc-600 pt-2">Sem histórico confiável na hora da decisão.</p>
            </div>
          </div>

          <div className="space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#00f0ff]">Depois</p>
            <ScreenshotFrame
              src="/shots/ranking.png"
              alt="Ranking de estatísticas do SCOUT21 após a coleta"
              label="app · ranking"
              maxAspect="16 / 10"
            />
            <ScreenshotFrame
              src="/shots/dashboard.png"
              alt="Painel de prontidão do elenco no SCOUT21"
              label="app · prontidão"
              maxAspect="16 / 10"
            />
          </div>
        </div>

        <div className="mt-12 text-center md:text-left">
          <a
            href="/criar-conta"
            onClick={goToSignup('antes-depois')}
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold text-sm rounded-lg transition-all"
          >
            Quero o depois no meu time
            <ArrowRight size={18} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
};
