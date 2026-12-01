import React, { useState } from 'react';
import { NewsletterTriggerButton } from '../../NewsletterPopup';
import { scrollToSection } from '../shared/scroll';
import type { LandingPageProps } from '../types';
import { JP7_PATH } from '../../../utils/jacksonPollock7';

/** P1-5 — slim acquisition nav: fewer competing exits; secondary links in menu/footer. */
const PRIMARY_LINKS = [
  { href: '#perguntas', label: 'Produto' },
  { href: '#teste-gratis', label: 'Teste' },
  { href: '#faq', label: 'FAQ' },
] as const;

interface LandingNavProps {
  onGoToSignup?: LandingPageProps['onGoToSignup'];
  onGoToLogin?: LandingPageProps['onGoToLogin'];
  goToSignup: (where: string) => (e: React.MouseEvent) => void;
  goToCalculator: (where: string) => (e: React.MouseEvent) => void;
  trackLogin: (where: string) => void;
  trackBlog: (where: string) => void;
}

export const LandingNav: React.FC<LandingNavProps> = ({
  goToSignup,
  goToCalculator,
  trackLogin,
  trackBlog,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleHash = (href: string, e: React.MouseEvent<HTMLAnchorElement>) => {
    scrollToSection(e, href);
    setMobileMenuOpen(false);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-950/95 backdrop-blur-lg border-b border-zinc-800/50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-12 py-3 md:py-4">
        <div className="flex items-center justify-between gap-3 min-w-0">
          <a href="/" className="flex items-center shrink-0 min-w-0" aria-label="SCOUT21 — início">
            <img src="/public-logo.png.png" alt="SCOUT21" className="h-12 md:h-14 w-auto" />
          </a>

          <div className="hidden md:flex items-center gap-8">
            {PRIMARY_LINKS.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                onClick={(e) => handleHash(href, e)}
                className="transition-colors text-sm font-medium text-zinc-400 hover:text-white"
              >
                {label}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={() => trackLogin('nav-desktop')}
              className="px-3 py-2 text-zinc-400 hover:text-white transition-colors text-sm font-medium"
            >
              Login
            </button>
            <a
              href="/criar-conta"
              onClick={goToSignup('nav-desktop')}
              className="px-4 py-2.5 bg-[#00f0ff] hover:bg-[#00d4e6] text-black font-semibold text-sm rounded-lg transition-all"
            >
              Teste grátis
            </a>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="p-2 text-zinc-400 hover:text-white rounded-lg shrink-0"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {mobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
            <a
              href="/criar-conta"
              onClick={goToSignup('nav-mobile')}
              className="px-3 py-2 bg-[#00f0ff] text-black font-semibold text-xs rounded-lg shrink-0"
            >
              Teste grátis
            </a>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="md:hidden pt-3 pb-2 border-t border-zinc-800/50 mt-3 flex flex-col gap-1">
            {PRIMARY_LINKS.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                onClick={(e) => handleHash(href, e)}
                className="text-sm font-medium py-2 text-zinc-300"
              >
                {label}
              </a>
            ))}
            <a href="#assistente" onClick={(e) => handleHash('#assistente', e)} className="text-sm py-2 text-zinc-500">
              IA
            </a>
            <a href="#telegram" onClick={(e) => handleHash('#telegram', e)} className="text-sm py-2 text-zinc-500">
              Telegram
            </a>
            <a
              href={JP7_PATH}
              onClick={(e) => {
                goToCalculator('nav-mobile-menu')(e);
                setMobileMenuOpen(false);
              }}
              className="text-sm py-2 text-zinc-500"
            >
              Calculadora
            </a>
            <a
              href="/blog"
              onClick={() => {
                trackBlog('nav-mobile-menu');
                setMobileMenuOpen(false);
              }}
              className="text-sm py-2 text-zinc-500"
            >
              Blog
            </a>
            <button
              type="button"
              onClick={() => {
                trackLogin('nav-mobile-menu');
                setMobileMenuOpen(false);
              }}
              className="text-left text-sm font-medium py-2 text-zinc-400"
            >
              Login
            </button>
            <NewsletterTriggerButton
              source="nav-mobile-menu"
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400"
            />
          </div>
        ) : null}
      </div>
    </nav>
  );
};
