import { Router } from 'express';
import type { GameModule } from '../../shared/types.js';
import { GameRepository } from './GameRepository.js';
import { AppError } from '../../shared/errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const now = () => new Date().toISOString();

export function createGameRouter(module: GameModule, repository: GameRepository): Router {
  const router = Router();

  // POST /start — 새 게임 시작
  router.post('/start', asyncHandler(async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const playerId = typeof body['playerId'] === 'string' ? body['playerId'] : null;
    const session = module.createGame(body);
    repository.save(session, playerId);
    const data = module.getPublicView(session, []);
    res.status(201).json({ success: true, data, timestamp: now() });
  }));

  // POST /:gameId/guess — 추측 제출
  router.post('/:gameId/guess', asyncHandler(async (req, res) => {
    const session = repository.findById(req.params['gameId'] as string);
    if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
    if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);

    const { input } = req.body as { input: string };
    const result = module.submitGuess(session, input);
    repository.save(session);
    repository.saveGuess(session.id, result.attempt, result.input, result.result);

    res.json({ success: true, data: result, timestamp: now() });
  }));

  // GET /:gameId — 게임 상태 조회
  router.get('/:gameId', asyncHandler(async (req, res) => {
    const session = repository.findById(req.params['gameId'] as string);
    if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);

    const guesses = repository.findGuesses(session.id);
    const data = module.getPublicView(session, guesses);

    res.json({ success: true, data, timestamp: now() });
  }));

  return router;
}
