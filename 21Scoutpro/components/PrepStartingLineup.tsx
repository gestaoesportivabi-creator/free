import React from 'react';
import type { Player } from '../types';
import { athleteRosterLabel } from '../utils/athleteRosterLabel';
import { pickDefaultLineup } from '../utils/prepReopen';

interface PrepStartingLineupProps {
  relatedPlayers: Player[];
  courtIds: string[];
  ballStart: 'us' | 'opponent' | null;
  teamName: string;
  onCourtChange: (ids: string[]) => void;
  onBallStart: (side: 'us' | 'opponent') => void;
}

function isGoalkeeper(player: Player | undefined): boolean {
  return String(player?.position || '').trim() === 'Goleiro';
}

export function courtLineupReady(courtIds: string[], relatedPlayers: Player[]): boolean {
  if (courtIds.length !== 5) return false;
  const byId = new Map(relatedPlayers.map((player) => [String(player.id).trim(), player]));
  const court = courtIds.map((id) => byId.get(id)).filter((player): player is Player => Boolean(player));
  if (court.length !== 5) return false;
  const keepers = court.filter(isGoalkeeper).length;
  return keepers === 1;
}

export const PrepStartingLineup: React.FC<PrepStartingLineupProps> = ({
  relatedPlayers,
  courtIds,
  ballStart,
  teamName,
  onCourtChange,
  onBallStart,
}) => {
  const byId = new Map(relatedPlayers.map((player) => [String(player.id).trim(), player]));
  const courtPlayers = courtIds.map((id) => byId.get(id)).filter((player): player is Player => Boolean(player));
  const relatedIds = relatedPlayers.map((player) => String(player.id).trim());

  const toggleCourt = (player: Player) => {
    const id = String(player.id).trim();
    if (courtIds.includes(id)) {
      onCourtChange(courtIds.filter((item) => item !== id));
      return;
    }
    if (courtIds.length >= 5) return;
    if (isGoalkeeper(player) && courtPlayers.some(isGoalkeeper)) return;
    if (isGoalkeeper(player)) {
      onCourtChange([id, ...courtIds.filter((item) => item !== id)]);
      return;
    }
    onCourtChange([...courtIds, id]);
  };

  const applyDefault = () => {
    const picked = pickDefaultLineup(
      relatedPlayers.map((player) => ({
        id: String(player.id).trim(),
        position: player.position,
        jerseyNumber: player.jerseyNumber,
        name: player.name,
      }))
    );
    if (picked) onCourtChange(picked.court);
  };

  return (
    <div className="bg-zinc-950/80 rounded-3xl border border-zinc-800 p-6 shadow-lg space-y-5" data-testid="prep-starting-lineup">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-white font-bold uppercase text-sm">Quem começa em quadra</h3>
        <button
          type="button"
          onClick={applyDefault}
          data-testid="prep-select-default-lineup"
          className="ml-auto px-3 py-1.5 rounded-lg text-xs font-bold uppercase bg-zinc-700 text-[#00f0ff] hover:bg-zinc-600 transition-colors"
        >
          Goleiro e os 4
        </button>
      </div>
      <p className="text-zinc-400 text-xs">
        Escolha 1 goleiro e 4 atletas de linha entre os relacionados. Os outros ficam no banco.
      </p>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 5 }).map((_, index) => {
          const player = courtPlayers[index];
          return (
            <div
              key={index}
              className={`min-h-[88px] rounded-xl border p-2 text-center ${
                player ? 'border-[#00f0ff] bg-[#00f0ff]/10' : 'border-dashed border-zinc-700 bg-black'
              }`}
            >
              <p className="text-[10px] font-bold uppercase text-zinc-500">
                {index === 0 ? 'Goleiro' : `Linha ${index}`}
              </p>
              {player ? (
                <>
                  <p className="mt-1 text-xs font-bold text-white break-words">{athleteRosterLabel(player).label}</p>
                  <p className="text-[10px] text-zinc-400">#{player.jerseyNumber}</p>
                </>
              ) : (
                <p className="mt-3 text-[10px] text-zinc-600">Vazio</p>
              )}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {relatedIds.map((id) => {
          const player = byId.get(id);
          if (!player) return null;
          const selected = courtIds.includes(id);
          const blockedKeeper = isGoalkeeper(player) && courtPlayers.some(isGoalkeeper) && !selected;
          const blockedFull = courtIds.length >= 5 && !selected;
          return (
            <button
              key={id}
              type="button"
              data-testid={`prep-court-${id}`}
              disabled={blockedKeeper || blockedFull}
              onClick={() => toggleCourt(player)}
              className={`rounded-lg border px-3 py-2 text-left text-xs ${
                selected
                  ? 'border-emerald-400 bg-emerald-500/10 text-white'
                  : blockedKeeper || blockedFull
                    ? 'border-zinc-800 bg-zinc-900 text-zinc-600'
                    : 'border-zinc-700 bg-black text-white hover:border-[#00f0ff]'
              }`}
            >
              <span className="font-bold">#{player.jerseyNumber} {athleteRosterLabel(player).label}</span>
              <span className={`mt-1 block text-[10px] ${isGoalkeeper(player) ? 'text-amber-400' : 'text-zinc-500'}`}>
                {isGoalkeeper(player) ? 'Goleiro' : player.position || 'Linha'}
              </span>
            </button>
          );
        })}
      </div>
      {relatedPlayers.length === 0 && (
        <p className="text-zinc-500 text-sm">Relacione o elenco acima para escolher quem começa.</p>
      )}

      <div data-testid="prep-ball-start" className="rounded-xl border-2 border-[#00f0ff]/70 bg-[#00f0ff]/10 p-3">
        <h3 className="text-white font-bold uppercase text-sm mb-1">Quem começa com a bola?</h3>
        <p className="mb-3 text-xs text-zinc-300">Já vem marcado o nosso time. Troque se o adversário começa com a bola.</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="prep-ball-us"
            onClick={() => onBallStart('us')}
            className={`min-h-[48px] rounded-xl border-2 px-4 py-3 text-sm font-bold uppercase ${
              ballStart === 'us'
                ? 'border-[#00f0ff] bg-[#00f0ff]/20 text-[#00f0ff]'
                : 'border-zinc-800 bg-black text-zinc-400'
            }`}
          >
            {teamName}
          </button>
          <button
            type="button"
            data-testid="prep-ball-opponent"
            onClick={() => onBallStart('opponent')}
            className={`min-h-[48px] rounded-xl border-2 px-4 py-3 text-sm font-bold uppercase ${
              ballStart === 'opponent'
                ? 'border-red-500 bg-red-500/20 text-red-400'
                : 'border-zinc-800 bg-black text-zinc-400'
            }`}
          >
            Adversário
          </button>
        </div>
      </div>
    </div>
  );
};
