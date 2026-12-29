import React, { useMemo, useState, useEffect } from 'react';
import { Activity, ChevronDown, ChevronRight, Calendar, Trophy, Search, ChevronsUpDown, Save } from 'lucide-react';
import { Player, WeeklySchedule } from '../types';
import { normalizeScheduleDays } from '../utils/scheduleUtils';
import { wellnessApi } from '../services/api';
import { resolveEquipeIdFromSchedules } from '../utils/resolveEquipeId';
import { formatDateSafe } from '../utils/dateUtils';
import { fetchPseJogosFromApi, fetchPseTreinosFromApi } from '../utils/wellnessStaffData';
import type { CalendarSavedMatch } from '../utils/calendarListStatus';
import { athleteRosterLabel } from '../utils/athleteRosterLabel';
import { userFacingError } from '../utils/userFacingError';
import { EmptyState } from './EmptyState';
import { LoadingMessage } from './LoadingMessage';
import {
  resolveWellnessJogoId,
  savedJogoIdFromBulk,
  type WellnessAgendaMatch,
} from '../utils/wellnessJogoLink';

type Period = 'matutino' | 'vespertino' | 'noturno';

function getPeriodFromTime(timeStr: string): Period {
  if (!timeStr || !timeStr.trim()) return 'vespertino';
  const [h, m] = timeStr.split(':').map(Number);
  const hours = (h || 0) + (m || 0) / 60;
  if (hours < 12) return 'matutino';
  if (hours < 18) return 'vespertino';
  return 'noturno';
}

function periodLabel(p: Period): string {
  return p === 'matutino' ? 'Matutino' : p === 'vespertino' ? 'Vespertino' : 'Noturno';
}

type PseEvent =
  | { type: 'treino'; eventKey: string; date: string; time: string; activity: string; period: Period }
  | { type: 'jogo'; eventKey: string; date: string; time?: string; opponent: string; competition?: string };

type ChampionshipMatchForPse = WellnessAgendaMatch;

interface PseTabProps {
  schedules: WeeklySchedule[];
  championshipMatches: ChampionshipMatchForPse[];
  players: Player[];
  matches?: CalendarSavedMatch[];
}

type StoredPseJogos = Record<string, Record<string, number>>;
type StoredPseTreinos = Record<string, Record<string, number>>;

export const PseTab: React.FC<PseTabProps> = ({
  schedules = [],
  championshipMatches = [],
  players = [],
  matches = [],
}) => {
  const [pseJogos, setPseJogos] = useState<StoredPseJogos>({});
  const [pseTreinos, setPseTreinos] = useState<StoredPseTreinos>({});
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [playerSearch, setPlayerSearch] = useState('');
  const [savingEventKey, setSavingEventKey] = useState<string | null>(null);
  const [savedAtByEvent, setSavedAtByEvent] = useState<Record<string, string>>({});
  const [linkedJogoIdByAgenda, setLinkedJogoIdByAgenda] = useState<Record<string, string>>({});
  const [loadingPse, setLoadingPse] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        setLoadError('');
        const [jogos, treinos] = await Promise.all([
          fetchPseJogosFromApi(),
          fetchPseTreinosFromApi(schedules),
        ]);
        if (!mounted) return;
        setPseJogos(jogos);
        setPseTreinos(treinos);
      } catch (err) {
        console.error('Erro ao carregar PSE:', err);
        if (mounted) setLoadError(userFacingError(err, 'Não foi possível carregar a PSE. Tente novamente.'));
      } finally {
        if (mounted) setLoadingPse(false);
      }
    };
    load();
    const onRefresh = () => { load(); };
    window.addEventListener('wellness-updated', onRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('wellness-updated', onRefresh);
    };
  }, [schedules]);

  const saveJogo = (matchId: string, playerId: string, value: number | '') => {
    setPseJogos(prev => {
      const next = { ...prev, [matchId]: { ...(prev[matchId] || {}) } };
      if (value === '') delete next[matchId][playerId];
      else next[matchId][playerId] = value;
      return next;
    });
  };

  const saveTreino = (sessionKey: string, playerId: string, value: number | '') => {
    setPseTreinos(prev => {
      const next = { ...prev, [sessionKey]: { ...(prev[sessionKey] || {}) } };
      if (value === '') delete next[sessionKey][playerId];
      else next[sessionKey][playerId] = value;
      return next;
    });
  };

  const saveSessionToApi = async (ev: PseEvent) => {
    try {
      setSavingEventKey(ev.eventKey);
      if (ev.type === 'jogo') {
        const values = pseJogos[ev.eventKey] || {};
        const items = Object.entries(values)
          .filter(([, value]) => typeof value === 'number')
          .map(([jogadorId, value]) => ({ jogoId: ev.eventKey, jogadorId, value, valor: value }));
        if (items.length === 0) return;
        const saved = await wellnessApi.saveBulk('pse-jogo', items);
        const returnedId = savedJogoIdFromBulk(saved);
        if (returnedId && returnedId !== ev.eventKey) {
          setLinkedJogoIdByAgenda((prev) => ({ ...prev, [ev.eventKey]: returnedId }));
          setPseJogos((prev) => ({
            ...prev,
            [returnedId]: { ...(prev[returnedId] || {}), ...(prev[ev.eventKey] || {}) },
          }));
        }
      } else {
        const equipeId = resolveEquipeIdFromSchedules(schedules);
        if (!equipeId) {
          alert('Não foi possível salvar no servidor: equipe não identificada na programação.');
          return;
        }
        const values = pseTreinos[ev.eventKey] || {};
        const datePart = ev.eventKey.split('_')[0];
        const items = Object.entries(values)
          .filter(([, value]) => typeof value === 'number')
          .map(([jogadorId, value]) => ({ equipeId, data: datePart, jogadorId, value, valor: value }));
        if (items.length === 0) return;
        await wellnessApi.saveBulk('pse-treino', items);
      }
      setSavedAtByEvent(prev => ({ ...prev, [ev.eventKey]: new Date().toLocaleTimeString('pt-BR') }));
      window.dispatchEvent(new Event('wellness-updated'));
    } catch (err) {
      console.error('Erro ao salvar sessão PSE no servidor:', err);
      const detail = userFacingError(err, 'Não foi possível salvar a PSE. Verifique a conexão e tente novamente.');
      alert(
        detail.toLowerCase().includes('não encontrado')
          ? 'Não foi possível salvar a PSE: o jogo desta partida não foi encontrado.'
          : detail
      );
    } finally {
      setSavingEventKey(null);
    }
  };

  const events = useMemo((): PseEvent[] => {
    const list: PseEvent[] = [];
    const active = (Array.isArray(schedules) ? schedules : []).filter(
      s => s && (s.isActive === true || s.isActive === 'TRUE' || s.isActive === 'true')
    );
    const seenTreino = new Set<string>();
    active.forEach(s => {
      try {
        const flat = normalizeScheduleDays(s);
        if (!Array.isArray(flat)) return;
        flat.forEach(day => {
          const act = (day?.activity || '').trim();
          if (act !== 'Treino' && act !== 'Musculação') return;
          const date = day?.date || '';
          const time = day?.time || '00:00';
          const sessionKey = `${date}_${time}_${act}`;
          if (!date || seenTreino.has(sessionKey)) return;
          seenTreino.add(sessionKey);
          list.push({
            type: 'treino',
            eventKey: sessionKey,
            date,
            time,
            activity: act,
            period: getPeriodFromTime(time),
          });
        });
      } catch (_) {}
    });
    (Array.isArray(championshipMatches) ? championshipMatches : []).forEach(m => {
      if (!m?.id || !m?.date) return;
      const collectedId =
        linkedJogoIdByAgenda[m.id] || resolveWellnessJogoId(m, matches, championshipMatches);
      list.push({
        type: 'jogo',
        eventKey: collectedId || m.id,
        date: m.date,
        time: m.time,
        opponent: m.opponent || '—',
        competition: m.competition,
      });
    });
    list.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
    return list;
  }, [schedules, championshipMatches, matches, linkedJogoIdByAgenda]);

  const resolveEventData = (ev: PseEvent): Record<string, number> | undefined => {
    if (ev.type === 'jogo') return pseJogos[ev.eventKey];
    return pseTreinos[ev.eventKey];
  };

  const teamAverage = (ev: PseEvent): number | null => {
    const data = resolveEventData(ev);
    if (!data) return null;
    const values = Object.values(data).filter((v): v is number => typeof v === 'number' && v >= 0 && v <= 10);
    if (values.length === 0) return null;
    return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
  };

  const getStoredValue = (ev: PseEvent, playerId: string): number | '' => {
    const data = resolveEventData(ev);
    const v = data?.[playerId];
    return v != null && v >= 0 && v <= 10 ? v : '';
  };

  const saveValue = (ev: PseEvent, playerId: string, value: number | '') => {
    if (ev.type === 'jogo') saveJogo(ev.eventKey, playerId, value);
    else saveTreino(ev.eventKey, playerId, value);
  };

  const activePlayers = useMemo(() => {
    const list = (Array.isArray(players) ? players : []).filter(p => p && !p.isTransferred);
    if (!playerSearch.trim()) return list;
    const q = playerSearch.toLowerCase();
    return list.filter(p => athleteRosterLabel(p).label.toLowerCase().includes(q) || (p.name || '').toLowerCase().includes(q));
  }, [players, playerSearch]);

  const filteredEvents = useMemo(() => {
    return events.filter(ev => {
      if (dateFrom && ev.date < dateFrom) return false;
      if (dateTo && ev.date > dateTo) return false;
      return true;
    });
  }, [events, dateFrom, dateTo]);

  if (loadingPse) {
    return <LoadingMessage activeTab="pse" />;
  }

  if (events.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in pb-12">
        <div className="bg-black p-4 sm:p-6 rounded-3xl border border-zinc-900 shadow-lg">
          <EmptyState
            icon={<Activity size={48} className="text-[#00f0ff] opacity-70" />}
            title="Nenhum treino ou jogo para PSE"
            description="Cadastre treinos na Programação (Treino ou Musculação) e/ou jogos na Tabela de Campeonato para preencher a PSE (0-10) de cada atleta."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {loadError && (
        <div role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {loadError}
        </div>
      )}
      <div className="bg-black p-4 sm:p-6 rounded-3xl border border-zinc-800 shadow-lg">
        <h2 className="text-xl sm:text-2xl font-black text-white flex items-start sm:items-center gap-2 uppercase tracking-wide mb-2 leading-tight">
          <Activity className="text-[#00f0ff] shrink-0 mt-0.5 sm:mt-0" /> PSE (Treinos e Jogos)
        </h2>
        <p className="text-zinc-400 text-xs font-bold mb-4 leading-relaxed">
          PSE é a Percepção Subjetiva de Esforço. A escala vai de 0 a 10: 0 é repouso e 10 é o esforço máximo. Preencha por atleta em cada treino ou jogo. A média da equipe aparece no Monitoramento Fisiológico.
        </p>
        {(() => {
          const lastGame = [...filteredEvents].reverse().find((event) => event.type === 'jogo');
          if (!lastGame) return null;
          return (
            <button
              type="button"
              data-testid="pse-last-match"
              onClick={() => setExpandedKey(lastGame.eventKey)}
              className="mb-4 min-h-11 rounded-lg border border-zinc-700 px-3 text-xs font-bold uppercase text-zinc-100"
            >
              Abrir a última partida
            </button>
          );
        })()}

        <div className="flex flex-col gap-3 mb-4 bg-zinc-900/50 rounded-xl p-3 border border-zinc-800 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <div className="flex min-w-0 items-center gap-2">
              <Calendar size={14} className="shrink-0 text-zinc-400" />
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="min-h-[44px] w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs [color-scheme:dark] sm:w-auto" placeholder="De" />
            </div>
            <span className="text-zinc-400 text-xs">até</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="min-h-[44px] w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs [color-scheme:dark] sm:w-auto" placeholder="Até" />
          </div>
          <div className="relative w-full sm:w-48">
            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input type="text" value={playerSearch} onChange={e => setPlayerSearch(e.target.value)} placeholder="Buscar atleta..." className="min-h-[44px] w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-6 pr-2 py-1 text-white text-xs" />
          </div>
          <button type="button" onClick={() => setExpandedKey(expandedKey ? null : filteredEvents[0]?.eventKey || null)} className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1 bg-zinc-800 text-zinc-200 px-3 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-zinc-700 sm:ml-auto">
            <ChevronsUpDown size={12} /> Expandir
          </button>
        </div>

        <div className="space-y-2">
          {filteredEvents.length === 0 ? (
            <EmptyState title="Nenhuma sessão neste período" description="Ajuste as datas para ver treinos e jogos." />
          ) : filteredEvents.map(ev => {
            const isExpanded = expandedKey === ev.eventKey;
            const avg = teamAverage(ev);
            const totalPlayers = (Array.isArray(players) ? players : []).filter(p => p && !p.isTransferred).length;
            const filledCount = (() => {
              const d = ev.type === 'jogo' ? pseJogos[ev.eventKey] : pseTreinos[ev.eventKey];
              if (!d) return 0;
              return Object.values(d).filter(v => typeof v === 'number' && v >= 0 && v <= 10).length;
            })();
            return (
              <div
                key={ev.eventKey}
                className="rounded-2xl border border-zinc-800 overflow-hidden bg-zinc-900/50"
              >
                <button
                  type="button"
                  onClick={() => setExpandedKey(prev => (prev === ev.eventKey ? null : ev.eventKey))}
                  className="w-full flex flex-col gap-2 p-4 text-left hover:bg-zinc-800/50 transition-colors sm:flex-row sm:items-center sm:gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 w-full sm:flex-1">
                  {isExpanded ? (
                    <ChevronDown size={20} className="text-zinc-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <ChevronRight size={20} className="text-zinc-500 flex-shrink-0 mt-0.5" />
                  )}
                  {ev.type === 'treino' ? (
                    <Calendar size={18} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Trophy size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="flex flex-col gap-0.5 text-white font-bold text-sm leading-snug sm:flex-row sm:items-baseline sm:gap-2">
                      <span>{formatDateSafe(ev.date)}</span>
                      <span>
                        {ev.type === 'treino' ? ev.activity : `vs ${ev.opponent}`}
                      </span>
                    </p>
                    <p className="text-zinc-500 text-xs">
                      {ev.type === 'treino'
                        ? `${ev.time || '—'} · ${periodLabel(ev.period)}`
                        : (ev.competition || '—')}
                    </p>
                  </div>
                  </div>
                  <div className="flex items-center gap-2 pl-11 sm:pl-0 sm:ml-auto shrink-0">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold flex-shrink-0 ${ev.type === 'treino' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {ev.type === 'treino' ? 'Treino' : 'Jogo'}
                  </span>
                  <span className="text-[10px] text-zinc-600 font-bold flex-shrink-0">{filledCount}/{totalPlayers}</span>
                  <div className="flex items-baseline gap-1 flex-shrink-0">
                    {avg != null ? (
                      <span className={`font-black text-lg ${ev.type === 'treino' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {avg}
                      </span>
                    ) : (
                      <span className="text-zinc-600 text-sm">—</span>
                    )}
                    <span className="text-zinc-500 text-[10px] uppercase">média</span>
                  </div>
                  </div>
                </button>
                {isExpanded && (
                  <div className="p-4 pt-0 border-t border-zinc-800">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-[10px] text-zinc-500 uppercase font-bold">PSE por atleta (0-10)</p>
                      <button
                        type="button"
                        onClick={() => saveSessionToApi(ev)}
                        disabled={savingEventKey === ev.eventKey}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase transition-colors ${
                          savingEventKey === ev.eventKey
                            ? 'bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed'
                            : 'bg-[#00f0ff]/15 border-[#00f0ff]/40 text-[#00f0ff] hover:bg-[#00f0ff]/25'
                        }`}
                      >
                        <Save size={12} />
                        {savingEventKey === ev.eventKey ? 'Salvando...' : 'Salvar sessão'}
                      </button>
                    </div>
                    {savedAtByEvent[ev.eventKey] && (
                      <p className="text-[10px] text-emerald-400 mb-3">
                        Sessão salva no servidor às {savedAtByEvent[ev.eventKey]}.
                      </p>
                    )}
                    {activePlayers.length === 0 ? (
                      <EmptyState title="Nenhum atleta encontrado" description="Ajuste a busca ou cadastre atletas no elenco." />
                    ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {activePlayers.map(player => {
                        const val = getStoredValue(ev, player.id);
                        const valNum = typeof val === 'number' ? val : -1;
                        const inputBg = valNum >= 0 && valNum <= 3 ? 'bg-emerald-900/50 border-emerald-700' : valNum > 3 && valNum <= 6 ? 'bg-amber-900/40 border-amber-700' : valNum > 6 ? 'bg-red-900/40 border-red-700' : 'bg-zinc-800 border-zinc-600';
                        const rosterLabel = athleteRosterLabel(player);
                        return (
                        <div
                          key={player.id}
                          className="flex items-center gap-2 bg-black/50 rounded-xl px-3 py-2 border border-zinc-800"
                        >
                          <span className="text-xs text-white break-words flex-1" title={rosterLabel.title}>
                            {rosterLabel.label}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step={0.5}
                            value={val}
                            onChange={e => {
                              const raw = e.target.value;
                              if (raw === '') saveValue(ev, player.id, '');
                              else {
                                const v = parseFloat(raw);
                                if (!Number.isNaN(v) && v >= 0 && v <= 10) saveValue(ev, player.id, v);
                              }
                            }}
                            onClick={e => e.stopPropagation()}
                            className={`min-h-[44px] w-16 ${inputBg} rounded px-2 py-1 text-white text-xs text-center`}
                            placeholder="PSE"
                          />
                        </div>
                        );
                      })}
                    </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
