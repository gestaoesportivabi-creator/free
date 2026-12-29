import React, { useState } from 'react';
import { formatDateSafe, getTodayLocalYmd } from '../utils/dateUtils';

interface DashboardNewGameProps {
  onSave: (game: { opponent: string; date: string; time: string }) => Promise<boolean>;
}

export const DashboardNewGame: React.FC<DashboardNewGameProps> = ({ onSave }) => {
  const [open, setOpen] = useState(false);
  const [opponent, setOpponent] = useState('');
  const [date, setDate] = useState(getTodayLocalYmd);
  const [time, setTime] = useState('20:00');
  const [saving, setSaving] = useState(false);
  const [savedLabel, setSavedLabel] = useState('');

  const submit = async () => {
    if (!opponent.trim()) return;
    setSaving(true);
    const ok = await onSave({ opponent: opponent.trim(), date, time });
    setSaving(false);
    if (!ok) return;
    setSavedLabel(`Jogo salvo: ${opponent.trim()} em ${formatDateSafe(date)} às ${time}.`);
    setOpponent('');
    setOpen(false);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5" data-testid="dashboard-new-game">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-white font-black uppercase text-sm">Novo jogo</h2>
          <p className="text-zinc-400 text-xs mt-1">Adversário, data e hora.</p>
        </div>
        <button
          type="button"
          data-testid="dashboard-new-game-open"
          onClick={() => setOpen((value) => !value)}
          className="min-h-[44px] rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-black uppercase text-black"
        >
          Novo jogo
        </button>
      </div>
      {savedLabel && <p className="mt-3 text-sm text-emerald-300" data-testid="dashboard-new-game-saved">{savedLabel}</p>}
      {open && (
        <form
          className="mt-4 grid gap-3 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="text-[10px] font-bold uppercase text-zinc-500">
            Adversário
            <input
              value={opponent}
              onChange={(event) => setOpponent(event.target.value)}
              data-testid="dashboard-new-game-opponent"
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2 text-sm text-white"
            />
          </label>
          <label className="text-[10px] font-bold uppercase text-zinc-500">
            Data
            <input
              type="date"
              lang="pt-BR"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2 text-sm text-white [color-scheme:dark]"
            />
            <span className="mt-1 block text-[11px] font-medium normal-case text-zinc-400">{formatDateSafe(date)}</span>
          </label>
          <label className="text-[10px] font-bold uppercase text-zinc-500">
            Hora
            <input
              type="time"
              lang="pt-BR"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-black p-2 text-sm text-white [color-scheme:dark]"
            />
            <span className="mt-1 block text-[11px] font-medium normal-case text-zinc-400">{time} · 24 horas</span>
          </label>
          <button
            type="submit"
            disabled={saving || !opponent.trim()}
            data-testid="dashboard-new-game-save"
            className="sm:col-span-3 min-h-[44px] rounded-xl bg-[#00f0ff] px-4 py-2 text-xs font-black uppercase text-black disabled:opacity-50"
          >
            {saving ? 'Salvando…' : 'Salvar jogo'}
          </button>
        </form>
      )}
    </section>
  );
};
