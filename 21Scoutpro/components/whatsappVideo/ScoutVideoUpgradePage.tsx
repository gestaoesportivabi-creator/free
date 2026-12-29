import React from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import {
  APP_TRIAL_DIAS,
  EXPERIENCIA_DIAS,
  NUMERO_HUMANO,
  PLANOS_UPGRADE,
  UPGRADE_CTA_HREF,
} from '../../utils/whatsappVideoCobranca';

export const ScoutVideoUpgradePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#09090b] text-white" data-testid="scout-video-upgrade">
      <header className="border-b border-zinc-800 px-4 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Início
          </a>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#00f0ff]">
            Scout 21 Vídeo
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 space-y-8">
        <div
          role="status"
          data-testid="scout-video-cobranca-desligada"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-50"
        >
          A cobrança está desligada. Esta página não pede cartão, não manda Pix e não
          abre checkout. O robô do WhatsApp também não cobra.
        </div>

        <section className="space-y-3">
          <h1 className="text-3xl md:text-4xl font-black italic uppercase tracking-tight">
            Depois dos 7 dias, o jogo entra no plano
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
            A análise pelo WhatsApp é grátis por {EXPERIENCIA_DIAS} dias, com 3 clipes de até 60
            segundos. No 8º dia, ou quando a cota acaba, o valor é R$ 49 por jogo de até 40
            minutos ou R$ 149 por mês com 4 jogos. A conta do app continua com teste de{' '}
            {APP_TRIAL_DIAS} dias. Um prazo não mexe no outro.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3" data-testid="scout-video-planos">
          {PLANOS_UPGRADE.map((plano) => (
            <article
              key={plano.id}
              data-testid={`scout-video-plano-${plano.id}`}
              className={`rounded-2xl border p-5 ${
                plano.id === 'mes'
                  ? 'border-[#00f0ff]/60 bg-[#00f0ff]/5'
                  : 'border-zinc-800 bg-black/40'
              }`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00f0ff]">
                {plano.nome}
              </p>
              <p className="mt-3 text-3xl font-black">
                {plano.precoBrl === 0 ? 'R$ 0' : `R$ ${plano.precoBrl}`}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">{plano.resumo}</p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-zinc-800 bg-black/40 p-5 space-y-4">
          <h2 className="text-lg font-bold">Como seguir</h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Fale com a gente no {NUMERO_HUMANO}. Quem marca o plano como pago é o atendimento
            humano. Esta tela não cobra.
          </p>
          <a
            href={UPGRADE_CTA_HREF}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="scout-video-cta-whatsapp"
            className="inline-flex items-center gap-2 rounded-xl bg-[#00f0ff] px-5 py-3 text-xs font-bold uppercase tracking-wider text-black"
          >
            <MessageCircle size={16} />
            Falar no WhatsApp
          </a>
        </section>
      </main>
    </div>
  );
};
