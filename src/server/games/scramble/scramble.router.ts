import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { scrambleService } from './scramble.service.js';
import { scrambleRepository } from './scramble.repository.js';
import type { ScrambleState } from '../../../shared/types.js';
import { AppError } from '../../../shared/errors.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';

const now = () => new Date().toISOString();

// 기본 CRUD 라우트 (start / guess / get)
const baseRouter = createGameRouter(scrambleService, scrambleRepository);

// 추가 엔드포인트
const ext = Router();

// POST /:gameId/hint — 힌트 요청 (글자 하나 공개)
ext.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = scrambleRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

  const state = session.state as ScrambleState;

  // 힌트 초과 검증
  if (state.hintCount >= state.maxHints) {
    throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 400);
  }

  // 아직 공개되지 않은 인덱스 중 랜덤 하나 공개
  const revealed = new Set(state.hints.map(h => parseInt(h.split(':')[0]!)));
  const available = [...state.answer].map((_, i) => i).filter(i => !revealed.has(i));
  const idx = available[Math.floor(Math.random() * available.length)]!;
  state.hints.push(`${idx}:${state.answer[idx]}`);
  state.hintCount++;

  scrambleRepository.save(session);

  res.json({
    success: true,
    data: {
      hints: state.hints,
      hintCount: state.hintCount,
    },
    timestamp: now(),
  });
}));

// 두 라우터 합치기
export const scrambleRouter = Router();
scrambleRouter.use(baseRouter);
scrambleRouter.use(ext);
