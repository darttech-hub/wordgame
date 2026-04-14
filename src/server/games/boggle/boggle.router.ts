import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { boggleService } from './boggle.service.js';
import { boggleRepository } from './boggle.repository.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AppError } from '../../../shared/errors.js';
import type { BoggleState } from '../../../shared/types.js';

const now = () => new Date().toISOString();
const baseRouter = createGameRouter(boggleService, boggleRepository);
const ext = Router();

// POST /:gameId/finish — voluntary or time-up end
ext.post('/:gameId/finish', asyncHandler(async (req, res) => {
  const session = boggleRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as BoggleState;
  session.isActive = false;
  session.isWon = state.totalScore > 0;
  session.updatedAt = now();
  boggleRepository.save(session);

  res.json({
    success: true,
    data: {
      foundWords: state.foundWords,
      totalScore: state.totalScore,
      totalValidWords: state.validWords.length,
      allValidWords: [...state.validWords].sort(),
    },
    timestamp: now(),
  });
}));

export const boggleRouter = Router();
boggleRouter.use(baseRouter);
boggleRouter.use(ext);
