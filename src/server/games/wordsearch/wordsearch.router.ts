import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { wordSearchService } from './wordsearch.service.js';
import { wordSearchRepository } from './wordsearch.repository.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AppError } from '../../../shared/errors.js';
import type { WordSearchState } from '../../../shared/types.js';

const now = () => new Date().toISOString();

// Base CRUD routes (start / guess / get)
const baseRouter = createGameRouter(wordSearchService, wordSearchRepository);

// Extension router for custom endpoints
const ext = Router();

// POST /:gameId/hint — reveal one word's placement
ext.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = wordSearchRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as WordSearchState;
  if (state.hintCount <= 0) throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 400);

  const remaining = state.placements.filter(p => !state.foundWords.includes(p.word));
  if (remaining.length === 0) throw new AppError('GAME_ALREADY_ENDED', '모든 단어를 찾았습니다', 409);

  const hinted = remaining[Math.floor(Math.random() * remaining.length)]!;
  state.hintCount--;
  wordSearchRepository.save(session);

  res.json({
    success: true,
    data: {
      word: hinted.word,
      placement: hinted,
      hintCount: state.hintCount,
    },
    timestamp: now(),
  });
}));

// Combine routers
export const wordSearchRouter = Router();
wordSearchRouter.use(baseRouter);
wordSearchRouter.use(ext);
