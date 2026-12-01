import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface StickyMobileCtaProps {
  goToSignup: (where: string) => (e: React.MouseEvent) => void;
}

/**
 * Keeps the primary trial CTA thumb-reachable on mobile after the hero scrolls away.
 */
export const StickyMobileCta: React.FC<StickyMobileCtaProps> = ({ goToSignup }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      setVisible(y > Math.min(window.innerHeight * 0.72, 640));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 md:hidden pointer-events-none transition-transform duration-300 ${
        visible ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="pointer-events-auto border-t border-zinc-800 bg-black/95 backdrop-blur-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <a
          href="/criar-conta"
          onClick={goToSignup('sticky-mobile')}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#00f0ff] px-4 py-3.5 text-sm font-semibold text-black"
        >
          Começar teste de 30 dias
          <ArrowRight size={16} aria-hidden />
        </a>
        <p className="mt-1.5 text-center text-[10px] text-zinc-500">Sem cartão · Cancele quando quiser</p>
      </div>
    </div>
  );
};
