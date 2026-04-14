import { Router } from 'express';
import { createGameRouter } from '../createGameRouter.js';
import { cryptogramService } from './cryptogram.service.js';
import { cryptogramRepository } from './cryptogram.repository.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AppError } from '../../../shared/errors.js';
import type { CryptogramState } from '../../../shared/types.js';

const now = () => new Date().toISOString();
const baseRouter = createGameRouter(cryptogramService, cryptogramRepository);
const ext = Router();

// POST /:gameId/hint — reveal one letter mapping
ext.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = cryptogramRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as CryptogramState;
  if (state.hintCount <= 0) throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 400);

  const unresolved = state.uniqueCipherLetters.filter(
    cl => !state.revealedLetters.includes(cl) &&
          state.playerMapping[cl] !== state.cipherToPlain[cl],
  );
  if (unresolved.length === 0) throw new AppError('GAME_ALREADY_ENDED', '모두 해독되었습니다', 409);

  const hintCipher = unresolved[Math.floor(Math.random() * unresolved.length)]!;
  const hintPlain = state.cipherToPlain[hintCipher]!;
  state.playerMapping[hintCipher] = hintPlain;
  state.revealedLetters.push(hintCipher);
  state.hintCount--;
  session.updatedAt = now();
  cryptogramRepository.save(session);

  res.json({
    success: true,
    data: { cipherLetter: hintCipher, plainLetter: hintPlain, hintCount: state.hintCount },
    timestamp: now(),
  });
}));

// POST /:gameId/check — return list of incorrectly mapped cipher letters
ext.post('/:gameId/check', asyncHandler(async (req, res) => {
  const session = cryptogramRepository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);

  const state = session.state as CryptogramState;
  const errorLetters: string[] = [];
  for (const [cipher, plain] of Object.entries(state.playerMapping)) {
    if (state.cipherToPlain[cipher] !== plain) errorLetters.push(cipher);
  }

  res.json({
    success: true,
    data: { errorLetters },
    timestamp: now(),
  });
}));

export const cryptogramRouter = Router();
cryptogramRouter.use(baseRouter);
cryptogramRouter.use(ext);
