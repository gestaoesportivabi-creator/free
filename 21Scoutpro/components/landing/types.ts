import type { MouseEvent } from 'react';

export interface LandingPageProps {
  onGetStarted: () => void;
  onGoToLogin?: () => void;
  /**
   * Leva ao cadastro self-service. CTAs de aquisição apontam para cá —
   * WhatsApp fica como suporte. Ver docs/PLANO_MESTRE_TRIAL_30D.md
   */
  onGoToSignup?: () => void;
  onGoToCalculator?: () => void;
}

/** Valores de `where` em `cta_signup_click`. */
export type SignupWhere =
  | 'nav-desktop'
  | 'nav-mobile'
  | 'hero'
  | 'ao-vivo'
  | 'pos-jogo'
  | 'telegram'
  | 'secao-teste-gratis'
  | 'faq'
  | 'cta-final'
  | 'sticky-mobile';

export type GoToSignup = (where: SignupWhere) => (e: MouseEvent) => void;
