import React from 'react';
import { ArrowRight } from 'lucide-react';
import { scrollToSection } from '../shared/scroll';
import { ScreenshotFrame } from '../shared/ScreenshotFrame';

interface HeroProps {
  goToSignup: (where: string) => (e: React.MouseEvent) => void;
}

export const Hero: React.FC<HeroProps> = ({ goToSignup }) => (
  <header className="relative min-h-[100svh] pt-24 md:pt-28 pb-16 md:pb-20 overflow-hidden bg-black">
    {/* Atmosphere — court-night gradient, not flat black */}
    <div
      className="pointer-events-none absolute inset-0"
      aria-hidden
      style={{
        background:
          'radial-gradient(ellipse 90% 70% at 78% 35%, rgba(0,240,255,0.16) 0%, transparent 52%), radial-gradient(ellipse 50% 40% at 12% 80%, rgba(0,240,255,0.06) 0%, transparent 55%), linear-gradient(180deg, #000 0%, #050508 55%, #09090b 100%)',
      }}
    />
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.07]"
      aria-hidden
      style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        maskImage: 'radial-gradient(ellipse 70% 60% at 50% 40%, black 20%, transparent 75%)',
      }}
    />

    <div className="relative max-w-7xl mx-auto px-4 md:px-8 lg:px-12 flex flex-col lg:flex-row lg:items-center gap-12 lg:gap-16 min-h-[calc(100svh-7rem)]">
      <div className="flex-1 max-w-xl min-w-0 space-y-7 landing-hero-copy">
        <p className="text-2xl md:text-3xl font-black italic tracking-tight text-[#00f0ff]">
          SCOUT21
        </p>
        <h1 className="landing-headline text-4xl sm:text-5xl md:text-[3.35rem] text-white leading-[1.02]">
          Saiba em segundos se o elenco aguenta treinar forte hoje
        </h1>
        <p className="landing-body-medium text-lg md:text-xl text-zinc-400 leading-relaxed max-w-lg">
          Prontidão, carga (ACWR), coleta ao vivo e atletas no Telegram — a comissão técnica decide
          com dados, não com achismo.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center pt-1">
          <a
            href="/criar-conta"
            onClick={goToSignup('hero')}
            className="group landing-cta-pulse inline-flex items-center justify-center gap-2 px-7 py-4 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold text-sm md:text-base rounded-lg transition-all"
          >
            Começar teste de 30 dias
            <ArrowRight className="group-hover:translate-x-0.5 transition-transform" size={18} />
          </a>
          <a
            href="#perguntas"
            onClick={(e) => scrollToSection(e, '#perguntas')}
            className="landing-body-medium text-zinc-400 hover:text-white text-sm transition-colors"
          >
            Ver o produto em ação
          </a>
        </div>
        <p className="text-xs text-zinc-500 tracking-wide">
          Sem cartão · Produto completo · Cancele quando quiser
        </p>
      </div>

      <div className="flex-1 w-full min-w-0 lg:max-w-[54%] landing-hero-visual">
        <ScreenshotFrame
          src="/shots/ranking.png"
          alt="Ranking de estatísticas do SCOUT21, com pódio dos artilheiros e tabela de gols por atleta"
          label="app · ranking ao vivo"
          priority
          maxAspect="16 / 10"
        />
      </div>
    </div>
  </header>
);
