import React from 'react';

const ITEMS = [
  { label: '30 dias grátis', detail: 'acesso completo' },
  { label: 'Sem cartão', detail: 'nem Pix no cadastro' },
  { label: 'Atletas no Telegram', detail: 'sem app extra' },
  { label: 'Coleta solo', detail: 'um técnico no banco' },
] as const;

/** Objection killers right under the hero — conversion, not decoration. */
export const TrustStrip: React.FC = () => (
  <section
    aria-label="Garantias do teste"
    className="border-y border-zinc-800/80 bg-zinc-950/90"
  >
    <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-12 py-5 md:py-6">
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {ITEMS.map((item) => (
          <li key={item.label} className="min-w-0">
            <p className="text-sm font-semibold text-white">{item.label}</p>
            <p className="text-xs text-zinc-500 mt-0.5">{item.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
