import React, { useState } from 'react';
import {
  GOAL_TIMELINE,
  INDICATOR_NOTES,
  INDICATOR_ROWS,
  MEETING_PLAYS,
  METHODOLOGY,
  OTHER_ANALYSES,
  SHOT_AUTHORSHIP,
  SHOT_NOTES,
  SHOT_OUTCOMES,
  SIX_PLAYERS,
  TRAINING_PLAN,
  EXAMPLE_SUMMARY,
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
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Resumo</h3>
            <Lines lines={EXAMPLE_SUMMARY} />
          </div>
        ) : null}

        {tab === 'gols' ? (
          <div className="space-y-5">
            <h3 className="text-sm font-semibold text-white">Linha do tempo dos gols</h3>
            {GOAL_TIMELINE.map((goal) => (
              <article key={goal.title} className="space-y-2">
                <p className="text-sm text-[#00f0ff]">
                  {goal.title} · {goal.score}
                </p>
                <Lines lines={goal.lines} />
              </article>
            ))}
          </div>
        ) : null}

        {tab === 'tabela' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Indicadores por equipe e por tempo</h3>
            <div className="hidden md:block">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="text-zinc-500">
                  <tr>
                    <th className="py-2 pr-2 font-medium">Indicador</th>
                    <th className="py-2 px-1 font-medium">A 1ºT</th>
                    <th className="py-2 px-1 font-medium">A 2ºT</th>
                    <th className="py-2 px-1 font-medium">A total</th>
                    <th className="py-2 px-1 font-medium">B 1ºT</th>
                    <th className="py-2 px-1 font-medium">B 2ºT</th>
                    <th className="py-2 pl-1 font-medium">B total</th>
                  </tr>
                </thead>
                <tbody>
                  {INDICATOR_ROWS.map((row) => (
                    <tr key={row.label} className="border-t border-zinc-800 align-top">
                      <td className="py-2 pr-2 text-zinc-200">{row.label}</td>
                      <td className="py-2 px-1">{row.a1}</td>
                      <td className="py-2 px-1">{row.a2}</td>
                      <td className="py-2 px-1">{row.aTotal}</td>
                      <td className="py-2 px-1">{row.b1}</td>
                      <td className="py-2 px-1">{row.b2}</td>
                      <td className="py-2 pl-1">{row.bTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden space-y-3">
              {INDICATOR_ROWS.map((row) => (
                <article key={row.label} className="border border-zinc-800 p-3 space-y-1 text-xs text-zinc-300">
                  <p className="text-sm text-white">{row.label}</p>
                  <p>Time A: 1ºT {row.a1} · 2ºT {row.a2} · total {row.aTotal}</p>
                  <p>Time B: 1ºT {row.b1} · 2ºT {row.b2} · total {row.bTotal}</p>
                </article>
              ))}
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
            <Lines lines={SHOT_NOTES} />
            <h4 className="text-sm font-semibold text-white">Autoria dos chutes — 19 de 35 com autoria</h4>
            <div className="space-y-2">
              {SHOT_AUTHORSHIP.map((row) => (
                <p key={row.role} className="text-xs text-zinc-300">
                  {row.role}: chutes {row.shots}, no alvo {row.onTarget}, fora {row.wide}, bloqueados {row.blocked}, incerto {row.uncertain}
                </p>
              ))}
            </div>
            <p className="text-xs text-zinc-500">Traço = ausência na amostra.</p>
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
                <p key={player.role} className="text-sm text-zinc-300">
                  {player.role}. {player.note}
                </p>
              ))}
            </article>
          </div>
        ) : null}

        {tab === 'treino' ? (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Plano de treino</h3>
            {TRAINING_PLAN.map((item) => (
              <article key={item.n} className="border border-zinc-800 p-3 space-y-1">
                <p className="text-sm text-white">
                  {item.n}. {item.title}
                </p>
                <p className="text-xs text-zinc-400">
                  Lance {item.when}. {item.dose}
                </p>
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
