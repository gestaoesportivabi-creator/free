import React, { useMemo, useState } from 'react';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import {
  APP_TRIAL_DIAS,
  EXPERIENCIA_DIAS,
  NUMERO_HUMANO,
  PLANOS_UPGRADE,
  UPGRADE_CTA_HREF,
  avaliarGatingUi,
  motivoParaTecnico,
} from '../../utils/whatsappVideoCobranca';

type DemoEstado = 'experiencia' | 'dia8' | 'mes';

const OPT_IN = new Date('2026-12-01T12:00:00.000Z');

export const ScoutVideoUpgradePage: React.FC = () => {
  const [demo, setDemo] = useState<DemoEstado>('dia8');

  const gating = useMemo(() => {
    if (demo === 'experiencia') {
      return avaliarGatingUi({
        optedInAt: OPT_IN,
        agora: new Date(OPT_IN.getTime() + 2 * 86_400_000),
        clipesProntos: 1,
        duracaoS: 45,
        appTrialEndsAt: new Date(OPT_IN.getTime() + 30 * 86_400_000),
      });
    }
    if (demo === 'mes') {
      return avaliarGatingUi({
        optedInAt: OPT_IN,
        agora: new Date(OPT_IN.getTime() + 9 * 86_400_000),
        clipesProntos: 3,
        duracaoS: 1800,
        planoPago: 'mes',
        jogosMesUsados: 1,
        mesAte: new Date(OPT_IN.getTime() + 40 * 86_400_000),
        appTrialEndsAt: new Date(OPT_IN.getTime() + 30 * 86_400_000),
      });
    }
    return avaliarGatingUi({
      optedInAt: OPT_IN,
      agora: new Date(OPT_IN.getTime() + 7 * 86_400_000),
      clipesProntos: 3,
      duracaoS: 45,
      appTrialEndsAt: new Date(OPT_IN.getTime() + 30 * 86_400_000),
    });
  }, [demo]);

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

        <section className="rounded-2xl border border-zinc-800 p-5 space-y-4">
          <h2 className="text-lg font-bold">Simulação local do gating</h2>
          <p className="text-sm text-zinc-400">
            Só para conferir o plano. Nada é gravado e nenhum pagamento é chamado.
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['experiencia', 'Dia 2, clipe'],
                ['dia8', 'Dia 8'],
                ['mes', 'Mês marcado pago'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`scout-video-demo-${id}`}
                onClick={() => setDemo(id)}
                className={`rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider ${
                  demo === id ? 'bg-[#00f0ff] text-black' : 'bg-zinc-900 text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <dl
            data-testid="scout-video-gating"
            className="grid gap-2 text-sm text-zinc-300 sm:grid-cols-2"
          >
            <div>
              <dt className="text-zinc-500">Permitido</dt>
              <dd data-testid="scout-video-gating-permitido">{gating.permitido ? 'sim' : 'não'}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Motivo</dt>
              <dd data-testid="scout-video-gating-motivo">{motivoParaTecnico(gating.motivo)}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Cobra</dt>
              <dd>não</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Trial do app libera WhatsApp</dt>
              <dd>não</dd>
            </div>
          </dl>
          {gating.oferta && gating.texto ? (
            <p data-testid="scout-video-oferta" className="text-sm leading-relaxed text-zinc-400">
              {gating.texto}
            </p>
          ) : null}
        </section>
      </main>
    </div>
  );
};
