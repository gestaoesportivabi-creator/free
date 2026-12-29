/**
 * Service para Jogos de Campeonato
 */

import prisma from '../config/database';
import { TenantInfo } from '../utils/tenant.helper';
import type { TransactionClient } from '../utils/transactionWithTenant';
import { championshipMatchesRepository } from '../repositories/championshipMatches.repository';
import { matchesRepository } from '../repositories/matches.repository';
import { NotFoundError } from '../utils/errors';

function db(tx?: TransactionClient) {
  return tx ?? prisma;
}

// Transformar jogo de campeonato do banco para frontend
function transformChampionshipMatchToFrontend(jogo: any) {
  return {
    id: jogo.id,
    date: jogo.data instanceof Date 
      ? `${jogo.data.getUTCFullYear()}-${String(jogo.data.getUTCMonth()+1).padStart(2,'0')}-${String(jogo.data.getUTCDate()).padStart(2,'0')}`
      : (typeof jogo.data === 'string' ? jogo.data.slice(0, 10) : jogo.data),
    time: jogo.horario || '',
    opponent: jogo.adversario,
    competition: jogo.competicao || '',
    location: jogo.local || '',
    scoreTarget: jogo.metaPontuacao || '',
    jogoId: jogo.jogoId || null,
    createdAt: jogo.createdAt instanceof Date ? jogo.createdAt.toISOString() : jogo.createdAt || undefined,
  };
}

export const championshipMatchesService = {
  /**
   * Buscar todos os jogos de campeonato do tenant
   */
  async getAll(tenantInfo: TenantInfo, tx?: TransactionClient) {
    const jogos = await championshipMatchesRepository.findAll(tenantInfo, tx);
    return jogos.map(transformChampionshipMatchToFrontend);
  },

  async getById(id: string, tenantInfo: TenantInfo, tx?: TransactionClient) {
    const jogo = await championshipMatchesRepository.findById(id, tenantInfo, tx);
    if (!jogo) throw new NotFoundError('Jogo de campeonato', id);
    return transformChampionshipMatchToFrontend(jogo);
  },

  async create(data: any, tenantInfo: TenantInfo, tx?: TransactionClient) {
    let equipeId = tenantInfo.equipe_ids?.[0];

    if (!equipeId && tenantInfo.tecnico_id) {
      const existente = await db(tx).equipe.findFirst({
        where: { tecnicoId: tenantInfo.tecnico_id, nome: 'Elenco' },
      });
      if (existente) {
        equipeId = existente.id;
      } else {
        const elenco = await db(tx).equipe.create({
          data: { nome: 'Elenco', tecnicoId: tenantInfo.tecnico_id },
        });
        equipeId = elenco.id;
      }
    }

    if (!equipeId) throw new Error('Equipe não encontrada para o tenant e não foi possível criar a equipe padrão.');

    let campeonato = await db(tx).campeonato.findFirst({
      where: { equipeId, nome: 'Jogos Agendados' },
    });
    if (!campeonato) {
      campeonato = await db(tx).campeonato.create({
        data: { equipeId, nome: 'Jogos Agendados' },
      });
    }

    const jogoData = {
      campeonatoId: campeonato.id,
      data: /^\d{4}-\d{2}-\d{2}$/.test((data.date || '').slice(0,10)) ? new Date(data.date.slice(0,10) + 'T12:00:00Z') : new Date(data.date),
      horario: data.time || null,
      equipe: 'Minha Equipe',
      adversario: data.opponent,
      competicao: data.competition || null,
      local: data.location || null,
      metaPontuacao: data.scoreTarget || null,
    };

    const jogo = await championshipMatchesRepository.create(jogoData, tx);
    return transformChampionshipMatchToFrontend(jogo);
  },

  async update(id: string, data: Partial<any>, tenantInfo: TenantInfo, tx?: TransactionClient) {
    const existing = await championshipMatchesRepository.findById(id, tenantInfo, tx);
    if (!existing) throw new NotFoundError('Jogo de campeonato', id);

    const jogoData: any = {};
    if (data.date) jogoData.data = /^\d{4}-\d{2}-\d{2}$/.test((data.date || '').slice(0,10)) ? new Date(data.date.slice(0,10) + 'T12:00:00Z') : new Date(data.date);
    if (data.time !== undefined) jogoData.horario = data.time || null;
    if (data.opponent !== undefined) jogoData.adversario = data.opponent;
    if (data.competition !== undefined) jogoData.competicao = data.competition || null;
    if (data.location !== undefined) jogoData.local = data.location || null;
    if (data.scoreTarget !== undefined) jogoData.metaPontuacao = data.scoreTarget || null;
    if (data.jogoId !== undefined) {
      const jogoId = data.jogoId ? String(data.jogoId) : null;
      if (jogoId) {
        const collected = await matchesRepository.findById(jogoId, tenantInfo, tx);
        if (!collected) throw new NotFoundError('Jogo', jogoId);
      }
      jogoData.jogoId = jogoId;
    }

    const jogo = await championshipMatchesRepository.update(id, jogoData, tx);
    return transformChampionshipMatchToFrontend(jogo);
  },

  async delete(id: string, tenantInfo: TenantInfo, tx?: TransactionClient): Promise<boolean> {
    const existing = await championshipMatchesRepository.findById(id, tenantInfo, tx);
    if (!existing) throw new NotFoundError('Jogo de campeonato', id);
    await championshipMatchesRepository.delete(id, tx);
    return true;
  },
};

