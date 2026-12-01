import React from 'react';
import { ArrowRight } from 'lucide-react';

interface MidCtaBandProps {
  goToSignup: (where: string) => (e: React.MouseEvent) => void;
}

/** P1-6 — full-width cyan recovery CTA after the three product questions. */
export const MidCtaBand: React.FC<MidCtaBandProps> = ({ goToSignup }) => (
  <section aria-label="Começar teste" className="bg-[#00f0ff]">
    <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
      <p className="landing-headline text-2xl md:text-3xl text-black leading-tight max-w-xl">
        Pronto para ver a prontidão do seu elenco?
      </p>
      <a
        href="/criar-conta"
        onClick={goToSignup('mid-cta-band')}
        className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-black hover:bg-zinc-900 text-[#00f0ff] font-semibold text-sm rounded-lg transition-colors shrink-0"
      >
        Começar teste de 30 dias
        <ArrowRight size={18} aria-hidden />
      </a>
    </div>
  </section>
);
