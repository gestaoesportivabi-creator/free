/**
 * PSE/PSR de jogo apontam para `jogos.id`.
 * A fisiologia manda o id de `campeonatos_jogos` quando a agenda ainda
 * não foi tratada como coleta. Este lookup devolve o jogo do tenant.
 */

import prisma from '../config/database';

export interface WellnessJogoRef {
  id: string;
  equipeId: string;
  adversario: string;
}

export interface WellnessAgendaRef {
  jogoId: string | null;
  data: Date;
  adversario: string;
  equipeId: string | null;
}

export function pickUniqueJogo<T extends { id: string; equipeId: string; adversario: string }>(
  rows: T[],
  opponent: string
): T | null {
  const name = opponent.trim().toLowerCase();
  if (!name) return null;
  const matches = rows.filter((row) => row.adversario.trim().toLowerCase() === name);
  return matches.length === 1 ? matches[0] : null;
}

export interface WellnessJogoLookup {
  findJogoById(id: string): Promise<{ id: string; equipeId: string } | null>;
  findAgenda(id: string): Promise<WellnessAgendaRef | null>;
  findJogosOnDay(equipeId: string, data: Date): Promise<WellnessJogoRef[]>;
}

export async function resolveWellnessJogoId(
  rawId: string,
  db: WellnessJogoLookup
): Promise<{ id: string; equipeId: string } | null> {
  const direct = await db.findJogoById(rawId);
  if (direct) return direct;

  const agenda = await db.findAgenda(rawId);
  if (!agenda?.equipeId) return null;

  if (agenda.jogoId) {
    const linked = await db.findJogoById(agenda.jogoId);
    if (linked && linked.equipeId === agenda.equipeId) return linked;
  }

  const sameDay = await db.findJogosOnDay(agenda.equipeId, agenda.data);
  const unique = pickUniqueJogo(sameDay, agenda.adversario);
  return unique ? { id: unique.id, equipeId: unique.equipeId } : null;
}

export async function lookupWellnessJogo(rawId: string): Promise<{ id: string; equipeId: string } | null> {
  return resolveWellnessJogoId(rawId, {
    async findJogoById(id) {
      return prisma.jogo.findUnique({
        where: { id },
        select: { id: true, equipeId: true },
      });
    },
    async findAgenda(id) {
      const agenda = await prisma.campeonatosJogos.findUnique({
        where: { id },
        select: {
          jogoId: true,
          data: true,
          adversario: true,
          campeonato: { select: { equipeId: true } },
        },
      });
      if (!agenda) return null;
      return {
        jogoId: agenda.jogoId,
        data: agenda.data,
        adversario: agenda.adversario,
        equipeId: agenda.campeonato.equipeId,
      };
    },
    async findJogosOnDay(equipeId, data) {
      return prisma.jogo.findMany({
        where: { equipeId, data },
        select: { id: true, equipeId: true, adversario: true },
      });
    },
  });
}
