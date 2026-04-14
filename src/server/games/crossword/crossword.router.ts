import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { crosswordService, computeSolvedClues, revealFirstEmpty } from './crossword.service.js';
import { crosswordRepository } from './crossword.repository.js';
import type { CrosswordState, CrosswordClue } from '../../../shared/types.js';
import { AppError } from '../../../shared/errors.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';

const now = () => new Date().toISOString();

// 기본 CRUD 라우트 (start / guess / get)
const baseRouter = createGameRouter(crosswordService, crosswordRepository);

// 추가 엔드포인트를 위한 extension router
const ext = Router();

// POST /:gameId/check — 현재 입력 상태 검증 (틀린 칸 표시)
ext.post('/:gameId/check', asyncHandler(async (req, res) => {
  const session = crosswordRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

  const state = session.state as CrosswordState;
  state.checkCount++;

  const errors: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cell = state.grid[r]![c]!;
      const filled = state.filledGrid[r]![c];
      if (!cell.isBlocked && filled !== null && filled !== cell.answer) {
        errors.push({ row: r, col: c });
      }
    }
  }

  crosswordRepository.save(session);
  res.json({ success: true, data: { errors, checkCount: state.checkCount }, timestamp: now() });
}));

// POST /:gameId/hint — 특정 클루의 첫 빈 칸 공개
ext.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = crosswordRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

  const { clueNumber, direction } = req.body as { clueNumber: number; direction: 'across' | 'down' };
  const state = session.state as CrosswordState;

  if (state.hintCount >= state.maxHints) {
    throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 400);
  }

  const clue = state.clues.find(
    (c: CrosswordClue) => c.number === clueNumber && c.direction === direction,
  );
  if (!clue) throw new AppError('INVALID_CLUE', '유효하지 않은 클루입니다', 400);

  const revealed = revealFirstEmpty(state, clue);
  state.hintCount++;
  state.solvedClues = computeSolvedClues(state);

  crosswordRepository.save(session);
  res.json({
    success: true,
    data: { revealed, hintCount: state.hintCount, solvedClues: state.solvedClues },
    timestamp: now(),
  });
}));

// 두 라우터 합치기
export const crosswordRouter = Router();
crosswordRouter.use(baseRouter);
crosswordRouter.use(ext);
