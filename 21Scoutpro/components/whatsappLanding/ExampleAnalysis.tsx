import React, { useState } from 'react';
import {
  EXAMPLE_SUMMARY,
  EXAMPLE_SUMMARY_HIGHLIGHTS,
  GOAL_TIMELINE,
  INDICATOR_NOTES,
  INDICATOR_ROWS,
  MEETING_PLAYS,
  METHODOLOGY,
  OTHER_ANALYSES,
  SHOT_AUTHORSHIP,
  SHOT_NOTES,
  SHOT_OUTCOMES,
  SHOT_WINDOWS,
  SIX_PLAYERS,
  TRAINING_NOTE,
  TRAINING_PLAN,
} from './exampleData';

const TABS = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'gols', label: 'Gols' },
  { id: 'tabela', label: 'Tabela' },
  { id: 'chutes', label: 'Finalizações' },
  { id: 'analises', label: 'Análises' },
  { id: 'treino', label: 'Treino' },
  { id: 'lances', label: 'Lances' },
  { id: 'metodo', label: 'Método' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="space-y-2 text-sm text-zinc-300 leading-relaxed">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

function IndicatorCards() {
  return (
    <div className="space-y-3" data-testid="indicator-cards">
      {INDICATOR_ROWS.map((row) => (
        <article key={row.label} className="border border-zinc-800 p-3 space-y-1 text-sm text-zinc-300">
          <p className="text-white">{row.label}</p>
          <p className="break-words">Time A: 1ºT {row.a1} · 2ºT {row.a2} · total {row.aTotal}</p>
          <p className="break-words">Time B: 1ºT {row.b1} · 2ºT {row.b2} · total {row.bTotal}</p>
        </article>
      ))}
    </div>
  );
}

export const ExampleAnalysis: React.FC = () => {
  const [tab, setTab] = useState<TabId>('resumo');

  return (
    <div className="space-y-4 scroll-mb-40 md:scroll-mb-0" data-testid="example-analysis">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Partes da análise experimental">
        {TABS.map((item) => {
          const selected = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`example-tab-${item.id}`}
              onClick={() => setTab(item.id)}
              className={`px-3 py-2 text-xs rounded-lg border ${
                selected
                  ? 'border-[#00f0ff] bg-[#00f0ff] text-black font-semibold'
                  : 'border-zinc-700 text-zinc-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="border border-zinc-800 bg-black p-4 md:p-6 space-y-4 min-w-0" role="tabpanel">
        {tab === 'resumo' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Resumo</h3>
            <div className="grid gap-3 sm:grid-cols-3" data-testid="summary-highlights">
              {EXAMPLE_SUMMARY_HIGHLIGHTS.map((item) => (
                <article key={item.value} className="border border-zinc-800 p-4 space-y-2">
                  <p className="text-3xl font-semibold text-[#00f0ff] leading-none">{item.value}</p>
                  <p className="text-sm text-zinc-300 leading-relaxed">{item.detail}</p>
                </article>
              ))}
            </div>
            <Lines lines={EXAMPLE_SUMMARY} />
          </div>
        ) : null}

        {tab === 'gols' ? (
          <div className="space-y-8" data-testid="goal-timeline">
            <h3 className="text-sm font-semibold text-white">Linha do tempo dos gols</h3>
            {GOAL_TIMELINE.map((goal) => (
              <article key={goal.title} className="space-y-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h4 className="text-sm text-[#00f0ff]">{goal.title}</h4>
                  <span className="text-sm text-white">{goal.score}</span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">{goal.intro}</p>
                <ol className="relative border-l border-zinc-700 ml-2 space-y-5">
                  {goal.events.map((event) => (
                    <li key={`${goal.title}-${event.at}`} className="pl-5 relative">
                      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#00f0ff]" />
                      <p className="text-xs text-[#00f0ff]">
                        {event.at} · {event.score} · {event.label}
                      </p>
                      <p className="text-sm text-zinc-300 leading-relaxed mt-1">{event.text}</p>
                      {event.cue ? (
                        <p className="text-sm text-white leading-relaxed mt-1">{event.cue}</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
                {'coverTitle' in goal ? (
                  <div className="border border-zinc-800 p-3 space-y-2">
                    <p className="text-sm text-white">{goal.coverTitle}</p>
                    <p className="text-sm text-zinc-300 leading-relaxed">{goal.cover}</p>
                    <p className="text-sm text-zinc-300 leading-relaxed">{goal.coverCue}</p>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        ) : null}

        {tab === 'tabela' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Indicadores por equipe e por tempo</h3>
            <div className="hidden xl:block">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="text-zinc-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Indicador</th>
                    <th className="py-2 px-2 font-medium">A 1ºT</th>
                    <th className="py-2 px-2 font-medium">A 2ºT</th>
                    <th className="py-2 px-2 font-medium">A total</th>
                    <th className="py-2 px-2 font-medium">B 1ºT</th>
                    <th className="py-2 px-2 font-medium">B 2ºT</th>
                    <th className="py-2 pl-2 font-medium">B total</th>
                  </tr>
                </thead>
                <tbody>
                  {INDICATOR_ROWS.map((row) => (
                    <tr key={row.label} className="border-t border-zinc-800 align-top">
                      <td className="py-2 pr-3 text-zinc-200">{row.label}</td>
                      <td className="py-2 px-2 break-words">{row.a1}</td>
                      <td className="py-2 px-2">{row.a2}</td>
                      <td className="py-2 px-2">{row.aTotal}</td>
                      <td className="py-2 px-2 break-words">{row.b1}</td>
                      <td className="py-2 px-2 break-words">{row.b2}</td>
                      <td className="py-2 pl-2 break-words">{row.bTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="xl:hidden">
              <IndicatorCards />
            </div>
            <Lines lines={INDICATOR_NOTES} />
          </div>
        ) : null}

        {tab === 'chutes' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Como terminaram as 35 finalizações</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {SHOT_OUTCOMES.map((item) => (
                <article key={item.label} className="border border-zinc-800 p-3">
                  <p className="text-xs text-zinc-500">{item.label}</p>
                  <p className="text-2xl text-white font-semibold">{item.value}</p>
                  <p className="text-sm text-zinc-300">{item.detail}</p>
                </article>
              ))}
            </div>
            <div className="space-y-2" data-testid="shot-windows">
              <h4 className="text-sm font-semibold text-white">Distribuição das finalizações no tempo</h4>
              <div className="grid gap-2 sm:grid-cols-3">
                {SHOT_WINDOWS.map((item) => (
                  <article key={item.label} className="border border-zinc-800 p-3">
                    <p className="text-xs text-zinc-500">{item.label}</p>
                    <p className="text-sm text-white">{item.range}</p>
                  </article>
                ))}
              </div>
            </div>
            <Lines lines={SHOT_NOTES} />
            <h4 className="text-sm font-semibold text-white">Autoria dos chutes — 19 de 35 com autoria</h4>
            <div className="hidden md:block" data-testid="shot-authorship-table">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="text-zinc-500">
                  <tr>
                    <th className="py-2 pr-2 font-medium">Jogador</th>
                    <th className="py-2 px-1 font-medium">Chutes</th>
                    <th className="py-2 px-1 font-medium">No alvo</th>
                    <th className="py-2 px-1 font-medium">Fora</th>
                    <th className="py-2 px-1 font-medium">Bloq.</th>
                    <th className="py-2 pl-1 font-medium">Incerto</th>
                  </tr>
                </thead>
                <tbody>
                  {SHOT_AUTHORSHIP.map((row) => (
                    <tr key={row.role} className="border-t border-zinc-800">
                      <td className="py-2 pr-2 text-zinc-200">{row.role}</td>
                      <td className="py-2 px-1">{row.shots}</td>
                      <td className="py-2 px-1">{row.onTarget}</td>
                      <td className="py-2 px-1">{row.wide}</td>
                      <td className="py-2 px-1">{row.blocked}</td>
                      <td className="py-2 pl-1">{row.uncertain}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden space-y-2" data-testid="shot-authorship-cards">
              {SHOT_AUTHORSHIP.map((row) => (
                <article key={row.role} className="border border-zinc-800 p-3 text-sm text-zinc-300 space-y-1">
                  <p className="text-white">{row.role}</p>
                  <p>Chutes {row.shots} · no alvo {row.onTarget} · fora {row.wide}</p>
                  <p>Bloqueados {row.blocked} · incerto {row.uncertain}</p>
                </article>
              ))}
            </div>
            <p className="text-xs text-zinc-500">Traço = ausência na amostra. Incerto se refere ao desfecho do chute.</p>
          </div>
        ) : null}

        {tab === 'analises' ? (
          <div className="space-y-5">
            <h3 className="text-sm font-semibold text-white">Demais análises</h3>
            {OTHER_ANALYSES.map((block) => (
              <article key={block.title} className="space-y-2">
                <p className="text-sm text-[#00f0ff]">{block.title}</p>
                <Lines lines={block.lines} />
              </article>
            ))}
            <article className="space-y-2">
              <p className="text-sm text-[#00f0ff]">Seis jogadores</p>
              <p className="text-xs text-zinc-500">Quinteto inicial a partir de 04:43.</p>
              {SIX_PLAYERS.map((player) => (
                <p key={player.role} className="text-sm text-zinc-300 leading-relaxed">
                  {player.role}. {player.note}
                </p>
              ))}
            </article>
          </div>
        ) : null}

        {tab === 'treino' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Plano de treino</h3>
            <p className="text-sm text-zinc-400">{TRAINING_NOTE}</p>
            {TRAINING_PLAN.map((item) => (
              <article key={item.n} className="border border-zinc-800 p-3 space-y-2">
                <p className="text-sm text-white">
                  {item.n}. {item.title}
                </p>
                <p className="text-xs text-zinc-400">
                  Lance {item.when}. {item.dose}
                </p>
                <p className="text-sm text-zinc-300 leading-relaxed">{item.exercise}</p>
                <p className="text-sm text-zinc-300">Medir: {item.measure}</p>
              </article>
            ))}
          </div>
        ) : null}

        {tab === 'lances' ? (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Dez lances da reunião</h3>
            <ol className="space-y-3">
              {MEETING_PLAYS.map((play) => (
                <li key={play.at} className="text-sm text-zinc-300">
                  <span className="text-[#00f0ff]">{play.at}</span> {play.title} {play.question}
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {tab === 'metodo' ? (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Metodologia</h3>
            <Lines lines={METHODOLOGY} />
          </div>
        ) : null}
      </div>
    </div>
  );
};
