import React, { useEffect, useState } from 'react';
import { SignupCta } from '../shared/Cta';
import type { GoToSignup } from '../types';

interface StickyCtaProps {
  goToSignup: GoToSignup;
  /** Bloco de fechamento: com ele na tela o CTA fixo sai para não duplicar. */
  closeEl: React.RefObject<HTMLElement>;
}

/** CTA fixo no mobile depois que o hero sai da tela. */
export const StickyCta: React.FC<StickyCtaProps> = ({ goToSignup, closeEl }) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const pastHero = window.scrollY > window.innerHeight * 0.8;
      const close = closeEl.current?.getBoundingClientRect();
      const closeVisible = close ? close.top < window.innerHeight : false;
      setShow(pastHero && !closeVisible);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [closeEl]);

  return (
    <div className="s21-sticky" data-show={show} {...(show ? {} : { inert: '' })}>
      <SignupCta where="sticky-mobile" goToSignup={goToSignup} />
      <p>30 dias grátis · Sem cartão</p>
    </div>
  );
};
