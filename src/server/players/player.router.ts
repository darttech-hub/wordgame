import { Router } from 'express';
import { randomUUID } from 'crypto';
import { PlayerRepository } from './player.repository.js';
import { AppError } from '../../shared/errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import type { GameType } from '../../shared/types.js';

const repo = new PlayerRepository();
const now = () => new Date().toISOString();

const NAME_REGEX = /^[가-힣a-zA-Z0-9 _-]+$/;
const VALID_GAME_TYPES: GameType[] = [
  'baseball', 'wordle', 'hangman', 'crossword', 'spellingbee', 'wordchain', 'scramble',
  'connections', 'wordladder', 'boggle', 'wordsearch', 'cryptogram', 'letterboxed',
];

export const playerRouter = Router();
export const rankingRouter = Router();

// POST /api/players — 이름으로 플레이어 생성 또는 기존 반환
playerRouter.post('/', asyncHandler(async (req, res) => {
  const { name } = req.body as { name?: string };

  if (!name || typeof name !== 'string') {
    throw new AppError('INVALID_NAME', '이름을 입력해주세요', 400);
  }

  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 20) {
    throw new AppError('INVALID_NAME', '이름은 2~20자여야 합니다', 400);
  }
  if (!NAME_REGEX.test(trimmed)) {
    throw new AppError('INVALID_NAME', '이름에 사용할 수 없는 문자가 포함되어 있습니다', 400);
  }

  // 이미 존재하면 기존 플레이어 반환
  const existing = repo.findByName(trimmed);
  if (existing) {
    res.json({ success: true, data: existing, timestamp: now() });
    return;
  }

  const player = repo.create(randomUUID(), trimmed);
  res.status(201).json({ success: true, data: player, timestamp: now() });
}));

// GET /api/players/:id — 플레이어 정보 조회
playerRouter.get('/:id', asyncHandler(async (req, res) => {
  const player = repo.findById(req.params['id'] as string);
  if (!player) throw new AppError('PLAYER_NOT_FOUND', '플레이어를 찾을 수 없습니다', 404);
  res.json({ success: true, data: player, timestamp: now() });
}));

// GET /api/rankings/:gameType — 게임별 랭킹 (상위 20명)
rankingRouter.get('/:gameType', asyncHandler(async (req, res) => {
  const gameType = req.params['gameType'] as string;
  if (!VALID_GAME_TYPES.includes(gameType as GameType)) {
    throw new AppError('INVALID_GAME_TYPE', '유효하지 않은 게임 타입입니다', 400);
  }
  const rankings = repo.getRankings(gameType as GameType);
  res.json({ success: true, data: rankings, timestamp: now() });
}));
