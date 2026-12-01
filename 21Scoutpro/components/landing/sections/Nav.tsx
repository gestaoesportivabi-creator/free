import React, { useEffect, useState } from 'react';
import { scrollToSection } from '../shared/scroll';
import { SignupCta } from '../shared/Cta';
import type { GoToSignup } from '../types';

const LINKS = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#atleta', label: 'Atleta' },
  { href: '#teste', label: 'Teste grátis' },
  { href: '#faq', label: 'Dúvidas' },
] as const;

interface NavProps {
  goToSignup: GoToSignup;
  trackLogin: (where: string) => void;
}

export const Nav: React.FC<NavProps> = ({ goToSignup, trackLogin }) => {
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className="s21-nav" data-solid={solid} aria-label="Principal">
      <div className="s21-wrap s21-nav__row">
        <a href="/" className="s21-nav__logo" aria-label="SCOUT21, início">
          <img src="/landing/logo-mark.png" alt="SCOUT21" width={149} height={96} />
        </a>

        <div className="s21-nav__links">
          {LINKS.map(({ href, label }) => (
            <a key={href} href={href} onClick={(e) => scrollToSection(e, href)}>
              {label}
            </a>
          ))}
        </div>

        <div className="s21-nav__actions">
          <button type="button" className="s21-nav__login" onClick={() => trackLogin('nav')}>
            Entrar
          </button>
          <span className="s21-nav__desktop-cta">
            <SignupCta where="nav-desktop" goToSignup={goToSignup} label="Testar grátis" small />
          </span>
          <span className="s21-nav__mobile-cta">
            <SignupCta where="nav-mobile" goToSignup={goToSignup} label="Testar grátis" small />
          </span>
        </div>
      </div>
    </nav>
  );
};
