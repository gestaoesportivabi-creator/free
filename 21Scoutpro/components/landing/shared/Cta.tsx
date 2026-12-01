import React from 'react';
import type { GoToSignup, SignupWhere } from '../types';
import { HERO } from '../content';

export const Arrow: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface SignupCtaProps {
  where: SignupWhere;
  goToSignup: GoToSignup;
  label?: string;
  small?: boolean;
  className?: string;
}

export const SignupCta: React.FC<SignupCtaProps> = ({ where, goToSignup, label = HERO.cta, small, className = '' }) => (
  <a
    href="/criar-conta"
    onClick={goToSignup(where)}
    className={`s21-cta${small ? ' s21-cta--sm' : ''} ${className}`}
  >
    {label}
    {small ? null : <Arrow />}
  </a>
);

export const SignupLink: React.FC<SignupCtaProps> = ({ where, goToSignup, label = HERO.cta }) => (
  <a href="/criar-conta" onClick={goToSignup(where)} className="s21-link">
    {label}
    <Arrow size={16} />
  </a>
);

export const Guarantee: React.FC = () => (
  <ul className="s21-guarantee" aria-label="Condições do teste">
    {HERO.guarantee.map((g) => (
      <li key={g}>{g}</li>
    ))}
  </ul>
);
