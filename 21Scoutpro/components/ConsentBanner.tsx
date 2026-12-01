import React, { useEffect, useRef, useState } from 'react';
import { grantAnalyticsConsent, denyAnalyticsConsent } from '../utils/analytics';
import { whenTailwindReady } from '../utils/tailwindReady';

const KEY = 'scout21_consent_v1';
const BODY_PADDING = '120px';

export const ConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const previousPaddingRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const gaLoaded = Boolean(window.__scout21_analytics_ready);
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(KEY);
    } catch {
      /* ignore */
    }
    if (!gaLoaded || saved) return;
    let alive = true;
    // Na homepage o Tailwind chega depois do primeiro paint; o banner espera por ele.
    void whenTailwindReady().then(() => {
      if (alive) setVisible(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || !visible) return;

    previousPaddingRef.current = document.body.style.paddingBottom;
    document.body.style.paddingBottom = BODY_PADDING;

    return () => {
      document.body.style.paddingBottom = previousPaddingRef.current;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Consentimento de cookies"
      className="fixed inset-x-0 bottom-0 z-[60] p-3 md:p-4 bg-zinc-950/95 border-t border-zinc-800 backdrop-blur"
    >
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-start md:items-center gap-3 md:gap-6">
        <p className="text-sm text-zinc-300 flex-1">
          Usamos cookies para medir o site (Google Analytics) e atribuir conversões de anúncios (Google Ads). Você pode recusar.
        </p>
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              denyAnalyticsConsent();
              setVisible(false);
            }}
            className="px-3 py-2 text-xs text-zinc-300 border border-zinc-700 rounded-md hover:border-zinc-500"
          >
            Recusar
          </button>
          <button
            type="button"
            onClick={() => {
              grantAnalyticsConsent();
              setVisible(false);
            }}
            className="px-3 py-2 text-xs bg-[#00f0ff] text-black font-semibold rounded-md"
          >
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
};
