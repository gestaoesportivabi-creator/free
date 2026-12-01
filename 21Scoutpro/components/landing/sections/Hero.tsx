import React from 'react';
import { ArrowRight } from 'lucide-react';
import { scrollToSection } from '../shared/scroll';

interface HeroProps {
  goToSignup: (where: string) => (e: React.MouseEvent) => void;
}

/**
 * Fase A (P0-1 + P0-2): full-bleed product plane + brand-first composition.
 * No inset browser card, no floating badges on media.
 */
export const Hero: React.FC<HeroProps> = ({ goToSignup }) => (
  <header className="relative min-h-[100svh] overflow-hidden bg-black">
    {/* P0-1 — edge-to-edge product plane */}
    <div className="absolute inset-0 landing-hero-bleed">
      <img
        src="/shots/dashboard.png"
        alt="Painel SCOUT21 com prontidão do elenco, disponibilidade e indicadores do dia"
        className="absolute inset-0 h-full w-full object-cover object-[70%_8%] sm:object-[75%_10%] md:object-[80%_8%] scale-[1.03]"
        loading="eager"
        decoding="sync"
        fetchPriority="high"
      />
      {/* Desktop: hold left for copy, keep product bright on the right */}
      <div
        className="absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, #000 0%, rgba(0,0,0,0.94) 28%, rgba(0,0,0,0.55) 48%, rgba(0,0,0,0.15) 68%, rgba(0,0,0,0.35) 100%), linear-gradient(180deg, rgba(0,0,0,0.5) 0%, transparent 22%, transparent 70%, rgba(0,0,0,0.75) 100%)',
        }}
        aria-hidden
      />
      {/* Mobile: product visible in upper half, heavy scrim only where copy sits */}
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.25) 28%, rgba(0,0,0,0.72) 55%, rgba(0,0,0,0.94) 78%, #000 100%)',
        }}
        aria-hidden
      />
      <div
        className="absolute inset-0 opacity-90"
        style={{
          background:
            'radial-gradient(ellipse 50% 45% at 78% 38%, rgba(0,240,255,0.14) 0%, transparent 62%)',
        }}
        aria-hidden
      />
    </div>

    {/* P0-2 — one composition: brand → headline → support → CTA */}
    <div className="relative z-10 flex min-h-[100svh] flex-col justify-end md:justify-center pt-28 pb-14 md:pb-24 px-4 md:px-8 lg:px-12">
      <div className="max-w-7xl mx-auto w-full">
        <div className="max-w-xl lg:max-w-[36rem] space-y-5 md:space-y-8 landing-hero-copy">
          <p className="landing-impact text-5xl sm:text-6xl md:text-7xl text-[#00f0ff] tracking-tight drop-shadow-[0_2px_24px_rgba(0,0,0,0.85)]">
            SCOUT21
          </p>
          <h1 className="landing-headline text-[2.4rem] sm:text-5xl md:text-6xl text-white leading-[0.98] drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)]">
            Saiba em segundos se o elenco aguenta treinar forte hoje
          </h1>
          <p className="landing-body-medium text-base sm:text-lg md:text-xl text-zinc-200 leading-relaxed max-w-md drop-shadow-[0_1px_12px_rgba(0,0,0,0.9)]">
            Prontidão, carga e coleta ao vivo — a comissão decide com dados, não com achismo.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
            <a
              href="/criar-conta"
              onClick={goToSignup('hero')}
              className="group landing-cta-pulse inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold text-base rounded-lg transition-all"
            >
              Começar teste de 30 dias
              <ArrowRight className="group-hover:translate-x-0.5 transition-transform" size={18} />
            </a>
            <a
              href="#perguntas"
              onClick={(e) => scrollToSection(e, '#perguntas')}
              className="landing-body-medium text-zinc-300 hover:text-white text-sm transition-colors underline-offset-4 hover:underline"
            >
              Ver o produto em ação
            </a>
          </div>
          <p className="text-xs text-zinc-400 tracking-wide">
            Sem cartão · Produto completo · Cancele quando quiser
          </p>
        </div>
      </div>
    </div>
  </header>
);
