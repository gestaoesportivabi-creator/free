/**
 * O Tailwind vem do CDN, injetado sem bloquear pelo index.html, que marca
 * `window.__scout21_tw` e dispara `scout21:tw-ready` quando ele carrega.
 * Telas estilizadas com Tailwind esperam isso para não pintar sem estilo.
 */

declare global {
  interface Window {
    __scout21_tw?: 'loading' | 'ready';
  }
}

export function isTailwindReady(): boolean {
  if (typeof window === 'undefined') return true;
  // Sem a marca (ex.: testes, HTML antigo em cache) não há o que esperar.
  return window.__scout21_tw !== 'loading';
}

export function whenTailwindReady(timeoutMs = 4000): Promise<void> {
  if (isTailwindReady()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('scout21:tw-ready', done);
      window.clearTimeout(timer);
      // O CDN processa o DOM via MutationObserver; um frame garante o CSS gerado.
      requestAnimationFrame(() => resolve());
    };
    const timer = window.setTimeout(done, timeoutMs);
    window.addEventListener('scout21:tw-ready', done);
  });
}
