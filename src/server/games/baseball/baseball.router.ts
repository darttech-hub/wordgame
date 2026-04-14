import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { baseballService } from './baseball.service.js';
import { baseballRepository } from './baseball.repository.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AppError } from '../../../shared/errors.js';

const baseRouter = createGameRouter(baseballService, baseballRepository);

// POST /:gameId/end — 게임 포기
baseRouter.post('/:gameId/end', asyncHandler(async (req, res) => {
  const session = baseballRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

  session.isActive = false;
  baseballRepository.save(session);

  res.json({
    success: true,
    data: { message: '게임이 종료되었습니다', answer: (session.state as { answer: number[] }).answer },
    timestamp: new Date().toISOString(),
  });
}));

export const baseballRouter: Router = baseRouter;
