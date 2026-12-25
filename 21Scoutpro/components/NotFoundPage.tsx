import React, { useEffect } from 'react';
import { Home, ArrowLeft, BookOpen } from 'lucide-react';
import { applyRouteMeta, currentPathname, notFoundMeta } from '../utils/seo';

interface NotFoundPageProps {
  onHome?: () => void;
}

/** 404 amigável — marca + caminho de volta (P3-4). */
export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onHome }) => {
  useEffect(() => {
    applyRouteMeta(notFoundMeta(currentPathname()));
  }, []);

  const goHome = () => {
    if (onHome) onHome();
    else window.location.assign('/');
  };

  const requested = currentPathname();

  return (
    <div className="min-h-dvh bg-black text-white flex flex-col items-center justify-center px-4 py-10">
      <a href="#conteudo-404" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:bg-[#00f0ff] focus:text-black focus:px-3 focus:py-2 focus:rounded-lg">
        Ir para o conteúdo
      </a>
      <img src="/public-logo.png.png" alt="SCOUT21" className="h-12 w-auto mb-8 opacity-90" />
      <main id="conteudo-404" className="flex flex-col items-center">
      <p className="text-[11px] uppercase tracking-[0.25em] text-[#00f0ff] font-semibold mb-3">404</p>
      <h1 className="text-2xl md:text-3xl font-black italic uppercase tracking-tight text-center max-w-md">
        Esta página não existe
      </h1>
      <p className="mt-3 text-sm text-zinc-400 text-center max-w-md leading-relaxed">
        O link pode estar antigo ou digitado errado. Volte ao início — o elenco e a coleta continuam
        no mesmo lugar.
      </p>
      {requested !== '/' ? (
        <p className="mt-3 text-xs text-zinc-500 text-center break-all max-w-md">
          Endereço pedido: <span className="text-zinc-300">{requested}</span>
        </p>
      ) : null}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={goHome}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00f0ff] text-black font-bold uppercase text-xs tracking-wider min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          <Home size={16} aria-hidden />
          Ir ao início
        </button>
        <a
          href="/blog"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-700 text-zinc-300 text-xs uppercase tracking-wider hover:border-zinc-500 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff]"
        >
          <BookOpen size={16} aria-hidden />
          Blog
        </a>
        <a
          href="/login"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-700 text-zinc-300 text-xs uppercase tracking-wider hover:border-zinc-500 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff]"
        >
          <ArrowLeft size={16} aria-hidden />
          Entrar
        </a>
      </div>
      </main>
    </div>
  );
};
