import React, { useState, useEffect } from 'react';
import { MatchScoutingWindow } from './MatchScoutingWindow';
import { MatchRecord, Player, Team } from '../types';
import { MatchType } from './MatchTypeModal';
import { championshipMatchesApi, matchesApi, teamsApi } from '../services/api';
import { readStoredTeamDisplayName, teamsNeedNameLookup } from '../utils/liveTeamName';
import { upsertMatchRecord } from '../utils/matchUpsert';
import {
  SAVE_UNCONFIRMED_MESSAGE,
  isUnconfirmedSaveError,
  verifyPostMatchEventLog,
  warnIfEventLogUnverified,
} from '../utils/verifyPostMatchEventLog';
import { isEmptyUnionEventLogError } from '../utils/eventLogConflict';
import {
  stashOpenMatchAnalysis,
  OPEN_MATCH_ANALYSIS_KEY,
  markKeepSessionAfterFinalize,
} from '../utils/openMatchAnalysis';
import {
  exitLiveScoutToDashboard,
  finalizeLiveScoutToDashboard,
  retainScoutProgressOnLeave,
} from '../utils/liveScoutExit';
import { isTrialExpiredSaveError } from '../utils/trialExpiredSave';
import { stashFinalizedMatch } from '../utils/finalizedMatchHandoff';
import { readKickoffTime, resolveRealtimeOpenTarget } from '../utils/reopenRealtimeCollection';
import { matchNeedsEventLogFetch } from '../utils/matchListState';
import { isPersistedServerMatchId } from '../utils/matchIds';
import { adoptServerMatch } from '../utils/realtimeMatchHydration';
import { preserveEncerradoStatus, saveLaterUi } from '../utils/matchStatus';
import { incompleteLiveSaveDestination, OPEN_GAME_LIST_KEY, stashOpenGameList } from '../utils/openGameList';
import type { LineupDraftRecord } from '../utils/startingLineupDraft';
import {
  clearExplicitScoutStart,
  isExplicitScoutStart,
  shouldReturnUnconfirmedRealtimeToPrep,
  stashOpenPrep,
} from '../utils/prepReopen';

// Recurso legado: tempo real está isolado/desativado na UI principal.
// Este componente permanece para possível reativação futura controlada.

interface RealtimeScoutData {
  matchId?: string;
  /** Id em campeonatos_jogos. Não é id de jogo. */
  agendaMatchId?: string;
  /** Horário do card. Separa dois jogos no mesmo dia contra o mesmo adversário. */
  time?: string;
  /** Cards da agenda com a mesma data, adversário e competição. 1 libera fallback sem hora. */
  scheduledBaseCount?: number;
  date: string;
  opponent: string;
  competition?: string;
  /** Mandante / Visitante — propagado da tabela de campeonato / partida salva */
  location?: string;
  players: Player[];
  teams: Team[];
  matchType: MatchType;
  extraTimeMinutes: number;
  selectedPlayerIds?: string[];
  lineup?: {
    players: string[];
    bench: string[];
    ballPossessionStart: 'us' | 'opponent';
    selectedPlayerIds?: string[];
  };
  /** Gravado só por Iniciar Scout / Confirmar e Iniciar. Reabrir pelo calendário não traz esta marca. */
  explicitStart?: boolean;
}

export type RealtimeScoutPageProps = {
  /** Router da App. Obrigatório: sem ele a saída cai no assign de /dashboard. */
  onSoftNavigateDashboard: () => void;
};

export const RealtimeScoutPage: React.FC<RealtimeScoutPageProps> = ({ onSoftNavigateDashboard }) => {
  const [scoutData, setScoutData] = useState<RealtimeScoutData | null>(null);
  const [match, setMatch] = useState<MatchRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eventLogHydrationFailed, setEventLogHydrationFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadRealtimeMatch = async () => {
      try {
        const storedData = localStorage.getItem('realtimeScoutData');
        if (!storedData) {
          setError('Nenhum dado de partida encontrado. Por favor, selecione uma partida novamente.');
          setIsLoading(false);
          return;
        }

        const data: RealtimeScoutData = JSON.parse(storedData);
        if (teamsNeedNameLookup(data.teams)) {
          try {
            const fetchedTeams = await teamsApi.getAll();
            if (Array.isArray(fetchedTeams) && fetchedTeams.length > 0) {
              data.teams = fetchedTeams as Team[];
            }
          } catch {
            /* o nome gravado nas configurações ainda pode completar o placar */
          }
          if (teamsNeedNameLookup(data.teams)) {
            const storedName = readStoredTeamDisplayName();
            if (storedName) {
              data.teams = [{ id: 'local-team', nome: storedName, tecnicoId: '', createdAt: '' }];
            }
          }
          try {
            localStorage.setItem('realtimeScoutData', JSON.stringify({ ...data, teams: data.teams }));
          } catch {
            /* a coleta segue com o nome já resolvido na memória */
          }
        }
        setScoutData(data);

        const locationFromPrep =
          typeof data.location === 'string' && data.location.trim() ? data.location.trim() : undefined;

        // Base local (fallback)
        let matchRecord: MatchRecord = {
          id: data.matchId || `temp-${Date.now()}`,
          date: data.date,
          opponent: data.opponent,
          competition: data.competition,
          location: locationFromPrep,
          status: 'disponivel',
          kickoffTime: data.time,
          result: 'E',
          goalsFor: 0,
          goalsAgainst: 0,
          teamStats: {
            goals: 0,
            assists: 0,
            passesCorrect: 0,
            passesWrong: 0,
            shotsOnTarget: 0,
            shotsOffTarget: 0,
            tacklesWithBall: 0,
            tacklesWithoutBall: 0,
            tacklesCounterAttack: 0,
            transitionErrors: 0,
          },
          playerStats: {},
        };

        let fetched: MatchRecord | null = null;
        if (data.matchId && isPersistedServerMatchId(data.matchId)) {
          try {
            const dbMatch = await matchesApi.getById(data.matchId);
            if (dbMatch?.id) {
              fetched = adoptServerMatch(dbMatch, locationFromPrep);
            }
          } catch (fetchErr) {
            setEventLogHydrationFailed(true);
            console.error(
              'Falha ao buscar a partida no servidor. A finalização não envia um log vazio.',
              fetchErr
            );
          }
        }

        let catalog: MatchRecord[] = [];
        if (!fetched || !fetched.postMatchEventLog?.length) {
          try {
            const all = await matchesApi.getAll();
            catalog = Array.isArray(all) ? all.filter((item) => item && item.teamStats) : [];
          } catch (catalogErr) {
            console.warn('Não foi possível listar partidas para reabrir a coleta.', catalogErr);
          }
        }

        const resolved = resolveRealtimeOpenTarget({
          requestedId: data.matchId,
          fetched,
          catalog,
          fixture: {
            date: data.date,
            opponent: data.opponent,
            competition: data.competition,
            time: data.time,
          },
          scheduledBaseCount: data.scheduledBaseCount,
        });

        if (resolved.match) {
          let chosen = resolved.match;
          if (matchNeedsEventLogFetch(chosen)) {
            try {
              const full = await matchesApi.getById(String(chosen.id));
              if (full?.id) {
                chosen = preserveEncerradoStatus(chosen, adoptServerMatch(full, locationFromPrep));
              }
            } catch (detailErr) {
              setEventLogHydrationFailed(true);
              console.warn('Falha ao carregar a fita da coleta existente.', detailErr);
            }
          }
          const kickoff = readKickoffTime(chosen) || data.time || '';
          matchRecord = {
            ...chosen,
            location: chosen.location?.trim() || locationFromPrep,
            ...(kickoff
              ? {
                  kickoffTime: kickoff,
                  lineup: chosen.lineup
                    ? { ...chosen.lineup, kickoffTime: chosen.lineup.kickoffTime || kickoff }
                    : chosen.lineup,
                }
              : {}),
          };
        } else if (resolved.ignoredForeignId) {
          matchRecord = { ...matchRecord, id: `temp-${Date.now()}` };
        }

        const storedSquad = Array.isArray(data.selectedPlayerIds) ? data.selectedPlayerIds : [];
        const storedLineup = data.lineup;
        const matchHasCourt = (matchRecord.lineup?.players?.filter(Boolean).length ?? 0) === 5
          && Boolean(matchRecord.lineup?.ballPossessionStart);
        const storedHasCourt = (storedLineup?.players?.filter(Boolean).length ?? 0) === 5
          && Boolean(storedLineup?.ballPossessionStart);
        if (!matchHasCourt && storedHasCourt && storedLineup) {
          matchRecord = {
            ...matchRecord,
            lineup: {
              players: storedLineup.players,
              bench: storedLineup.bench ?? [],
              selectedPlayerIds: storedLineup.selectedPlayerIds ?? storedSquad,
              ballPossessionStart: storedLineup.ballPossessionStart,
              clockSnapshot: matchRecord.lineup?.clockSnapshot,
            },
          };
        }
        const lineupSquad = matchRecord.lineup?.selectedPlayerIds?.length
          || matchRecord.lineup?.players?.length;
        const reopenMatch = lineupSquad || storedSquad.length === 0
          ? matchRecord
          : {
              ...matchRecord,
              lineup: {
                players: matchRecord.lineup?.players ?? [],
                bench: matchRecord.lineup?.bench ?? [],
                selectedPlayerIds: storedSquad,
                ballPossessionStart: matchRecord.lineup?.ballPossessionStart,
                clockSnapshot: matchRecord.lineup?.clockSnapshot,
              },
            };
        const explicitStart = isExplicitScoutStart(data);
        if (shouldReturnUnconfirmedRealtimeToPrep(reopenMatch, explicitStart)) {
          if (cancelled) return;
          clearExplicitScoutStart();
          const matchId = String(matchRecord.id || '').trim();
          stashOpenPrep({
            matchId: isPersistedServerMatchId(matchId) ? matchId : undefined,
            agendaMatchId: data.agendaMatchId,
          });
          stashOpenGameList();
          localStorage.removeItem('realtimeScoutData');
          exitLiveScoutToDashboard({
            hasLiveOpener: false,
            pushState: () => {},
            assign: (url) => window.location.assign(url),
            close: () => window.close(),
            onSoftNavigateDashboard,
            clockSnapshot: reopenMatch.lineup?.clockSnapshot,
          });
          return;
        }

        if (cancelled) return;
        setMatch(matchRecord);
        setIsLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error('Erro ao carregar dados da partida:', err);
        setError('Erro ao carregar dados da partida. Por favor, tente novamente.');
        setIsLoading(false);
      }
    };

    void loadRealtimeMatch();
    return () => {
      cancelled = true;
    };
  }, []);

  // Manter URL sempre em /scout-realtime: não permitir voltar para /dashboard nesta aba
  useEffect(() => {
    if (window.location.pathname !== '/scout-realtime') {
      window.history.replaceState({}, '', '/scout-realtime');
    }
    const handlePopState = () => {
      if (window.location.pathname !== '/scout-realtime') {
        window.history.replaceState({}, '', '/scout-realtime');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const exitRealtimeScout = () => {
    retainScoutProgressOnLeave(match?.lineup?.clockSnapshot);
    localStorage.removeItem('realtimeScoutData');
    if (window.opener && !window.opener.closed) {
      window.close();
      return;
    }
    exitLiveScoutToDashboard({
      hasLiveOpener: false,
      pushState: () => {},
      assign: (url) => window.location.assign(url),
      close: () => window.close(),
      onSoftNavigateDashboard,
      clockSnapshot: match?.lineup?.clockSnapshot,
    });
  };

  const leaveToGameList = () => {
    stashOpenGameList();
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.localStorage.setItem(OPEN_GAME_LIST_KEY, '1');
      } catch {
        /* a aba de origem segue onde estava */
      }
    }
    exitRealtimeScout();
  };

  const handoffToDashboardAnalysis = (finalizedId: string) => {
    stashOpenMatchAnalysis(finalizedId);
    markKeepSessionAfterFinalize();
    retainScoutProgressOnLeave(match?.lineup?.clockSnapshot);
    localStorage.removeItem('realtimeScoutData');
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.localStorage.setItem(OPEN_MATCH_ANALYSIS_KEY, finalizedId);
        try {
          window.opener.sessionStorage.setItem(
            'scout21_keep_session_until',
            String(Date.now() + 25_000)
          );
        } catch {
          /* ignore */
        }
        window.close();
        return;
      } catch {
        /* fall through to same-tab dashboard */
      }
    }
    // Router da App. Sem ele, assign('/dashboard') depois de guardar relógio e início.
    finalizeLiveScoutToDashboard({
      matchId: finalizedId,
      hasLiveOpener: false,
      pushState: () => {},
      assign: (url) => window.location.assign(url),
      close: () => window.close(),
      onSoftNavigateDashboard,
      clockSnapshot: match?.lineup?.clockSnapshot,
    });
  };

  const handleSave = async (
    savedMatch: MatchRecord | LineupDraftRecord,
    options?: { source?: 'manual' | 'autosave'; saveAsIncomplete?: boolean; lineupDraft?: boolean }
  ) => {
    const isAutosave = options?.source === 'autosave' || options?.lineupDraft === true;
    const saveAsIncomplete = options?.saveAsIncomplete === true;
    try {
      if (!savedMatch || (!options?.lineupDraft && !('teamStats' in savedMatch && savedMatch.teamStats))) {
        if (!isAutosave) alert('Dados da partida incompletos. Não foi possível salvar.');
        return;
      }
      const { saved } = await upsertMatchRecord(savedMatch as MatchRecord);
      if (!saved) {
        if (!isAutosave) alert(SAVE_UNCONFIRMED_MESSAGE);
        return undefined;
      }
      const sentLog = 'postMatchEventLog' in savedMatch ? savedMatch.postMatchEventLog : undefined;
      const expectedLogLength = Array.isArray(sentLog) ? sentLog.length : 0;
      const verified = await verifyPostMatchEventLog(saved, expectedLogLength);
      const kept = verified.match;
      if (verified.status === 'unavailable') {
        warnIfEventLogUnverified(verified.status, kept, expectedLogLength, verified.reason);
      } else if (verified.status === 'shorter') {
        console.warn(
          `Fita confirmada com ${verified.serverLogLength ?? 0} lance(s); a coleta local tem ${expectedLogLength} e foi mantida.`,
          kept.id
        );
        setMatch((prev) => (prev ? { ...prev, ...kept, id: kept.id, postMatchEventLog: sentLog } : kept));
        if (!isAutosave) alert(SAVE_UNCONFIRMED_MESSAGE);
        return undefined;
      }
      if (kept?.id) {
        setMatch((prev) => (prev ? { ...prev, ...kept, id: kept.id } : kept));
      }
      if (kept?.id && options?.lineupDraft) {
        const savedId = String(kept.id).trim();
        try {
          const raw = localStorage.getItem('realtimeScoutData');
          if (raw) {
            const stored = JSON.parse(raw) as RealtimeScoutData;
            localStorage.setItem('realtimeScoutData', JSON.stringify({ ...stored, matchId: savedId }));
          }
        } catch {
          /* o catálogo ainda acha a partida pela data e pelo adversário */
        }
        const agendaId = String(scoutData?.agendaMatchId || '').trim();
        if (agendaId && agendaId !== savedId) {
          try {
            await championshipMatchesApi.update(agendaId, { jogoId: savedId });
          } catch (linkErr) {
            console.warn('Não foi possível vincular a agenda à escalação gravada.', linkErr);
          }
        }
      }
      if (kept && !isAutosave) {
        // Finalizar coleta: sem alert nativo (e2e + UX); abre Análise em Dados do Jogo
        if (savedMatch.status === 'encerrado') {
          const finalizedId = String(kept.id || saved.id || savedMatch.id || '').trim();
          const agendaId = String(scoutData?.agendaMatchId || '').trim();
          if (finalizedId && agendaId && agendaId !== finalizedId) {
            try {
              await championshipMatchesApi.update(agendaId, { jogoId: finalizedId });
            } catch (linkErr) {
              console.warn('Não foi possível vincular a agenda à coleta finalizada.', linkErr);
            }
          }
          if (finalizedId) {
            stashFinalizedMatch({ ...kept, id: finalizedId, status: 'encerrado' });
            handoffToDashboardAnalysis(finalizedId);
          }
          return kept;
        }
        alert(
          saveAsIncomplete
            ? saveLaterUi(savedMatch.status).alert
            : 'Partida salva com sucesso! Os dados foram gravados no sistema.'
        );
        if (incompleteLiveSaveDestination(saveAsIncomplete) === 'game-list') {
          stashOpenGameList();
          if (window.opener && !window.opener.closed) {
            try {
              window.opener.localStorage.setItem(OPEN_GAME_LIST_KEY, '1');
            } catch {
              /* a aba de origem segue na visão geral */
            }
          }
        }
        exitRealtimeScout();
      }
      return kept;
    } catch (err) {
      console.error('Erro ao salvar partida:', err);
      if (isTrialExpiredSaveError(err)) {
        // A coleta permanece na tela; só o autosave engole o 402 para não interromper o relógio.
        if (!isAutosave) throw err;
        return undefined;
      }
      if (isEmptyUnionEventLogError(err)) {
        throw err;
      }
      if (isUnconfirmedSaveError(err)) {
        const sentLog = 'postMatchEventLog' in savedMatch ? savedMatch.postMatchEventLog : undefined;
        const expectedLogLength = Array.isArray(sentLog) ? sentLog.length : 0;
        const id = savedMatch.id != null ? String(savedMatch.id).trim() : '';
        if (id && expectedLogLength > 0 && 'teamStats' in savedMatch) {
          const verified = await verifyPostMatchEventLog({ ...savedMatch, id }, expectedLogLength);
          if (verified.status === 'confirmed') {
            setMatch((prev) => (prev ? { ...prev, ...verified.match, id: verified.match.id } : verified.match));
            return verified.match;
          }
        }
      }
      if (!isAutosave) alert(SAVE_UNCONFIRMED_MESSAGE);
    }
    return undefined;
  };

  const handleClose = () => {
    exitRealtimeScout();
  };

  const handleCollectionFinalized = (_matchId: string) => {
    // Handoff (stash + /dashboard) already ran inside handleSave for status=encerrado.
    // Do not call onClose/exitRealtimeScout here — that raced with navigation and beforeunload.
  };

  if (isLoading) {
    let openingLabel = 'Abrindo a coleta';
    try {
      const raw = localStorage.getItem('realtimeScoutData');
      const parsed = raw ? JSON.parse(raw) as { opponent?: string } : null;
      if (parsed?.opponent) openingLabel = `Abrindo a coleta contra ${parsed.opponent}`;
    } catch {
      /* ignore */
    }
    return (
      <div className="w-screen h-dvh min-h-dvh bg-zinc-950 flex items-center justify-center">
        <div className="text-center max-w-md mx-4">
          <div className="text-[#00f0ff] text-xl font-black uppercase mb-3">{openingLabel}</div>
          <div className="text-zinc-400 text-sm">A preparação já definiu quem começa. Em seguida aparece a quadra.</div>
        </div>
      </div>
    );
  }

  if (error || !scoutData || !match) {
    return (
      <div className="w-screen h-dvh min-h-dvh bg-black flex items-center justify-center">
        <div className="text-center max-w-md mx-4">
          <div className="text-red-400 text-xl font-black uppercase mb-4">Erro</div>
          <div className="text-zinc-400 text-sm mb-6">{error || 'Dados da partida não encontrados'}</div>
          <button
            onClick={leaveToGameList}
            data-testid="realtime-back-calendar"
            className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-bold uppercase text-sm rounded-xl transition-colors"
          >
            Voltar ao Calendário
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-dvh min-h-dvh overflow-hidden bg-black">
      <MatchScoutingWindow
        isOpen={true}
        onClose={handleClose}
        onBackToCalendar={leaveToGameList}
        onSave={handleSave}
        onCollectionFinalized={handleCollectionFinalized}
        match={match}
        players={scoutData.players}
        teams={scoutData.teams}
        matchType={scoutData.matchType}
        extraTimeMinutes={scoutData.extraTimeMinutes}
        selectedPlayerIds={scoutData.selectedPlayerIds}
        eventLogHydrationFailed={eventLogHydrationFailed}
      />
    </div>
  );
};
