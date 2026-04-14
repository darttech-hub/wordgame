import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { wordChainService } from './wordchain.service.js';
import { wordChainRepository } from './wordchain.repository.js';
import type { WordChainState } from '../../../shared/types.js';
import { AppError } from '../../../shared/errors.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';

const now = () => new Date().toISOString();

// 기본 CRUD 라우트 (start / guess / get)
const baseRouter = createGameRouter(wordChainService, wordChainRepository);

// 추가 엔드포인트
const ext = Router();

// POST /:gameId/giveup — 플레이어가 직접 포기
ext.post('/:gameId/giveup', asyncHandler(async (req, res) => {
  const session = wordChainRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

  const state = session.state as WordChainState;
  session.isActive = false;
  session.isWon = false;
  wordChainRepository.save(session);

  res.json({
    success: true,
    data: {
      chainLength: state.chainLength,
      usedWords: state.usedWords,
    },
    timestamp: now(),
  });
}));

// 두 라우터 합치기
export const wordChainRouter = Router();
wordChainRouter.use(baseRouter);
wordChainRouter.use(ext);
