import { z } from 'zod';
import { MATCH_STATUSES, asEventLogList } from './matchLifecycle';

export const matchStatusSchema = z.enum(MATCH_STATUSES);

export const legacyMatchStatusSchema = z.enum(['disponivel', 'em_andamento', 'encerrado', 'nao_executado']);

export const matchStatusInputSchema = z.union([matchStatusSchema, legacyMatchStatusSchema]);

export const postMatchEventSchema = z
  .object({
    id: z.string().min(1).optional(),
    clientEventId: z.string().min(1).optional(),
    time: z.string().optional(),
    period: z.string().optional(),
    playerId: z.string().optional(),
    action: z.string().optional(),
    tipo: z.string().optional(),
    subtipo: z.string().optional(),
  })
  .passthrough();

/** Sempre lista. Texto JSON, objeto ou null viram array na leitura. */
export const postMatchEventLogSchema = z.preprocess((value) => {
  if (value === undefined) return undefined;
  return asEventLogList(value);
}, z.array(postMatchEventSchema).optional());

export const matchWriteSchema = z
  .object({
    opponent: z.string().min(1).optional(),
    adversario: z.string().min(1).optional(),
    date: z.string().optional(),
    data: z.string().optional(),
    competition: z.string().optional(),
    campeonato: z.string().optional(),
    location: z.string().optional(),
    local: z.string().optional(),
    status: matchStatusInputSchema.optional(),
    collectionPhase: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
    postMatchEventLog: postMatchEventLogSchema,
    playerStats: z.record(z.unknown()).optional(),
    teamStats: z.record(z.unknown()).optional(),
    lineup: z.unknown().optional(),
    substitutionHistory: z.array(z.unknown()).optional(),
    eventLogWriteMode: z.literal('union').optional(),
    deletedEventIds: z.array(z.string()).optional(),
  })
  .passthrough();

export const matchCreateSchema = matchWriteSchema.refine((body) => Boolean(body.opponent || body.adversario), {
  message: 'Adversário é obrigatório.',
});

export const matchIdParamSchema = z.object({
  id: z.string().min(1),
});

export const matchDetailSchema = z
  .object({
    id: z.string().min(1),
    opponent: z.string(),
    date: z.string(),
    status: matchStatusSchema,
    postMatchEventLog: z.array(postMatchEventSchema),
    startedAt: z.string().nullable().optional(),
    endedAt: z.string().nullable().optional(),
    finalizedAt: z.string().nullable().optional(),
  })
  .passthrough();

export const matchListItemSchema = matchDetailSchema.extend({
  postMatchEventLog: z.array(postMatchEventSchema).optional(),
  postMatchEventCount: z.number().int().nonnegative().optional(),
});

export type MatchWriteDto = z.infer<typeof matchWriteSchema>;
export type MatchCreateDto = z.infer<typeof matchCreateSchema>;
export type MatchDetailDto = z.infer<typeof matchDetailSchema>;
