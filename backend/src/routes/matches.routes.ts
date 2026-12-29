/**
 * Routes para Jogos/Matches
 */

import { Router } from 'express';
import { matchesController } from '../controllers/matches.controller';
import { validate } from '../middleware/validation.middleware';
import { z } from 'zod';
import { matchCreateSchema, matchWriteSchema } from '../contracts/matchContract';

const router = Router();

router.get('/', matchesController.getAll);
router.get('/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }) })), matchesController.getById);
router.post('/', validate(z.object({ body: matchCreateSchema })), matchesController.create);
router.put(
  '/:id',
  validate(z.object({ params: z.object({ id: z.string().min(1) }), body: matchWriteSchema })),
  matchesController.update
);
router.delete('/:id', validate(z.object({ params: z.object({ id: z.string().min(1) }) })), matchesController.delete);

export default router;
