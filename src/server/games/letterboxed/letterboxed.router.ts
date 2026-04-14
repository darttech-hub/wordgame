import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { letterboxedService } from './letterboxed.service.js';
import { letterboxedRepository } from './letterboxed.repository.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AppError } from '../../../shared/errors.js';
import type { LetterboxedState } from '../../../shared/types.js';

const now = () => new Date().toISOString();
const baseRouter = createGameRouter(letterboxedService, letterboxedRepository);
const ext = Router();

// POST /:gameId/reset — reset word chain (keep puzzle)
ext.post('/:gameId/reset', asyncHandler(async (req, res) => {
  const session = letterboxedRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as LetterboxedState;
  state.usedLetters = [];
  state.wordChain = [];
  state.remainingLetters = [...state.allLetters];
  session.attempts = 0;
  session.updatedAt = now();
  letterboxedRepository.save(session);

  res.json({
    success: true,
    data: {
      sides: state.sides,
      wordChain: [],
      remainingLetters: state.remainingLetters,
    },
    timestamp: now(),
  });
}));

export const letterboxedRouter = Router();
letterboxedRouter.use(baseRouter);
letterboxedRouter.use(ext);
