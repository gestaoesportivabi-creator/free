import React from 'react';
import { Nav } from './sections/Nav';
import { Hero } from './sections/Hero';
import type { GoToSignup } from './types';

/** Id do nó irmão de `#root` que recebe a dobra estática antes do JS. */
export const LANDING_SHELL_ID = 's21-shell';

const noopSignup: GoToSignup = () => () => {};

/**
 * Nav + hero renderizados no build (vite.config.ts) para `index.html`, de modo
 * que a primeira dobra de `/` pinte sem esperar o JS. Tem de ser o mesmo markup
 * que `LandingPage` monta, senão a troca aparece.
 */
export const LandingShell: React.FC = () => (
  <>
    <Nav goToSignup={noopSignup} trackLogin={() => {}} />
    <main>
      <Hero goToSignup={noopSignup} />
    </main>
  </>
);
