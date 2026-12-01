import React, { useEffect, useState } from 'react';
import { track } from '../../../utils/analytics';
import { JP7_PATH } from '../../../utils/jacksonPollock7';
import { WhatsAppIcon } from '../shared/WhatsAppIcon';
import { SPORT } from '../content';

interface FooterProps {
  trackLogin: (where: string) => void;
  goToCalculator: (where: string) => (e: React.MouseEvent) => void;
}

const openNewsletter = () => {
  track('newsletter_button_click', { source: 'landing-footer' });
  window.dispatchEvent(new CustomEvent('scout21:newsletter-open'));
};

/** O WhatsApp flutuante só aparece depois do hero, para não ficar sobre a tela do produto. */
function usePastHero() {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return past;
}

export const Footer: React.FC<FooterProps> = ({ trackLogin, goToCalculator }) => {
  const showWa = usePastHero();
  return (
    <footer className="s21-footer">
      <div className="s21-wrap s21-footer__row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src="/landing/logo-mark.png" alt="SCOUT21" width={149} height={96} loading="lazy" />
          <span>Scout e elenco para o {SPORT}</span>
        </div>
        <nav className="s21-footer__links" aria-label="Rodapé">
          <a href={JP7_PATH} onClick={goToCalculator('footer')}>
            Calculadora 7 dobras
          </a>
          <a href="/blog" onClick={() => track('cta_blog_click', { where: 'footer' })}>
            Blog
          </a>
          <button type="button" onClick={openNewsletter}>
            Newsletter
          </button>
          <button type="button" onClick={() => trackLogin('footer')}>
            Entrar
          </button>
          <a href="/termos">Termos</a>
          <a href="/privacidade">Privacidade</a>
        </nav>
        <span>© 2026 SCOUT21</span>
      </div>
  
      <a
        href="https://wa.me/5548991486176?text=Olá%2C%20gostaria%20de%20mais%20informações%20sobre%20o%20SCOUT21"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('cta_whatsapp_click', { where: 'floating-widget' })}
        className="s21-wa"
        data-show={showWa}
        aria-label="Falar no WhatsApp"
      >
        <WhatsAppIcon />
      </a>
    </footer>
  );
};
