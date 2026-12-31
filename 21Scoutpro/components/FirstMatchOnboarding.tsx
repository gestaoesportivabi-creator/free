import React, { useState } from 'react';
import { Check, Flag, Shield, Users, type LucideIcon } from 'lucide-react';

interface FirstMatchOnboardingProps {
  hasTeam: boolean;
  playerCount: number;
  matchCount: number;
  collectionStarted: boolean;
  onOpenSettings: () => void;
  onOpenSquad: () => void;
  onCreateFirstMatch: () => void;
  onPrepareCollection: () => void;
}

export const FirstMatchOnboarding: React.FC<FirstMatchOnboardingProps> = ({
  hasTeam,
  playerCount,
  matchCount,
  collectionStarted,
  onOpenSettings,
  onOpenSquad,
  onCreateFirstMatch,
  onPrepareCollection,
}) => {
  const rosterDone = playerCount > 0;
  const matchDone = matchCount > 0;
  const collectionDone = collectionStarted;
  const doneCount = [rosterDone, matchDone, collectionDone].filter(Boolean).length;
  const progress = Math.round((doneCount / 3) * 100);
  const [expanded, setExpanded] = useState(progress < 100);

  if (progress === 100 && !expanded) {
    return (
      <section data-testid="first-match-onboarding" className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
        <button
          type="button"
          data-testid="first-match-onboarding-collapsed"
          onClick={() => setExpanded(true)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="text-sm font-bold text-zinc-200">Checklist do jogo concluído</span>
          <span data-testid="first-match-onboarding-progress" className="text-sm font-black text-[#00f0ff]">3 de 3 · 100%</span>
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="first-match-onboarding-title" data-testid="first-match-onboarding" className="rounded-2xl border border-[#00f0ff]/35 bg-gradient-to-br from-[#00f0ff]/12 via-zinc-950 to-zinc-950 p-5 sm:p-6 shadow-[0_0_30px_rgba(0,240,255,0.08)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-[10px] font-black uppercase tracking-[0.28em] text-[#00f0ff]">Primeiros passos</p>
          <h2 id="first-match-onboarding-title" className="mt-2 text-xl font-black uppercase italic tracking-tight text-white sm:text-2xl">Checklist do jogo</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-300">Cadastre o elenco, crie o jogo e prepare a coleta. Cada passo abre a tela certa.</p>
        </div>
        <p data-testid="first-match-onboarding-progress" className="text-sm font-black text-[#00f0ff]">{doneCount} de 3 · {progress}%</p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-zinc-800" aria-hidden>
        <div className="h-full bg-[#00f0ff] transition-all" style={{ width: `${progress}%` }} />
      </div>
      <ol className="mt-5 grid gap-3 sm:grid-cols-3" aria-label="Etapas para a primeira partida">
        <OnboardingStep
          icon={Users}
          label="Cadastrar elenco"
          complete={rosterDone}
          detail={rosterDone ? `${playerCount} atleta${playerCount === 1 ? '' : 's'} no elenco.` : hasTeam ? 'Abra o elenco e cadastre os atletas.' : 'Confirme a equipe e cadastre o elenco.'}
          onOpen={rosterDone ? onOpenSquad : hasTeam ? onOpenSquad : onOpenSettings}
        />
        <OnboardingStep
          icon={Flag}
          label="Criar jogo"
          complete={matchDone}
          detail={matchDone ? 'Jogo criado.' : 'Informe adversário, data e hora.'}
          onOpen={onCreateFirstMatch}
        />
        <OnboardingStep
          icon={Shield}
          label="Preparar coleta"
          complete={collectionDone}
          detail={collectionDone ? 'Coleta iniciada.' : 'Abra a preparação e inicie a coleta.'}
          onOpen={onPrepareCollection}
        />
      </ol>
    </section>
  );
};

function OnboardingStep({ icon: Icon, label, detail, complete, onOpen }: {
  icon: LucideIcon;
  label: string;
  detail: string;
  complete: boolean;
  onOpen: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={`w-full rounded-xl border p-4 text-left transition-colors hover:border-[#00f0ff]/50 ${complete ? 'border-emerald-400/35 bg-emerald-500/10' : 'border-zinc-700 bg-black/30'}`}
      >
        <div className="flex items-center gap-2">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full ${complete ? 'bg-emerald-400 text-black' : 'bg-zinc-800 text-[#00f0ff]'}`}>
            {complete ? <Check size={16} aria-hidden /> : <Icon size={16} aria-hidden />}
          </span>
          <span className="text-sm font-black uppercase tracking-wide text-white">{label}</span>
        </div>
        <p className="mt-3 text-xs leading-5 text-zinc-400">{detail}</p>
      </button>
    </li>
  );
}
