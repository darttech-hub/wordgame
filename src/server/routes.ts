import type { Application } from 'express';
import { baseballRouter } from './games/baseball/baseball.router.js';
import { wordleRouter } from './games/wordle/wordle.router.js';
import { hangmanRouter } from './games/hangman/hangman.router.js';
import { crosswordRouter } from './games/crossword/crossword.router.js';
import { spellingBeeRouter } from './games/spellingbee/spellingbee.router.js';
import { wordChainRouter } from './games/wordchain/wordchain.router.js';
import { scrambleRouter } from './games/scramble/scramble.router.js';
import { connectionsRouter } from './games/connections/connections.router.js';
import { wordLadderRouter } from './games/wordladder/wordladder.router.js';
import { boggleRouter } from './games/boggle/boggle.router.js';
import { wordSearchRouter } from './games/wordsearch/wordsearch.router.js';
import { cryptogramRouter } from './games/cryptogram/cryptogram.router.js';
import { letterboxedRouter } from './games/letterboxed/letterboxed.router.js';
import { GameRepository } from './games/GameRepository.js';
import { playerRouter, rankingRouter } from './players/player.router.js';
import { asyncHandler } from './middleware/asyncHandler.js';

const statsRepo = new GameRepository();

export function setupRoutes(app: Application): void {
  // 헬스 체크
  app.get('/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok' }, timestamp: new Date().toISOString() });
  });

  // 플레이어 / 랭킹 라우터
  app.use('/api/players', playerRouter);
  app.use('/api/rankings', rankingRouter);

  // 게임 라우터
  app.use('/api/games', baseballRouter);
  app.use('/api/wordle', wordleRouter);
  app.use('/api/hangman', hangmanRouter);
  app.use('/api/crossword', crosswordRouter);
  app.use('/api/spellingbee', spellingBeeRouter);
  app.use('/api/wordchain', wordChainRouter);
  app.use('/api/scramble', scrambleRouter);
  app.use('/api/connections', connectionsRouter);
  app.use('/api/wordladder', wordLadderRouter);
  app.use('/api/boggle', boggleRouter);
  app.use('/api/wordsearch', wordSearchRouter);
  app.use('/api/cryptogram', cryptogramRouter);
  app.use('/api/letterboxed', letterboxedRouter);

  // 전체 통계
  app.get('/api/stats', asyncHandler(async (_req, res) => {
    const stats = statsRepo.getStats();
    res.json({ success: true, data: stats, timestamp: new Date().toISOString() });
  }));
}
