import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { spellingBeeService } from './spellingbee.service.js';
import { spellingBeeRepository } from './spellingbee.repository.js';
import type { SpellingBeeState } from '../../../shared/types.js';
import { AppError } from '../../../shared/errors.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';

const now = () => new Date().toISOString();

// 기본 CRUD 라우트 (start / guess / get)
const baseRouter = createGameRouter(spellingBeeService, spellingBeeRepository);

// 추가 엔드포인트
const ext = Router();

// POST /:gameId/finish — 플레이어가 직접 게임 종료
ext.post('/:gameId/finish', asyncHandler(async (req, res) => {
  const session = spellingBeeRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

  const state = session.state as SpellingBeeState;
  session.isActive = false;
  session.isWon = state.foundWords.length > 0;
  spellingBeeRepository.save(session);

  res.json({
    success: true,
    data: {
      foundWords: state.foundWords,
      totalScore: state.totalScore,
      maxScore: state.maxScore,
      pangrams: state.pangrams,
      validWordCount: state.validWords.length,
    },
    timestamp: now(),
  });
}));

// 두 라우터 합치기
export const spellingBeeRouter = Router();
spellingBeeRouter.use(baseRouter);
spellingBeeRouter.use(ext);
