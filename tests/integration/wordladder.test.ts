import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

import { setDbPath, closeDb } from '../../src/server/db.js';
setDbPath(':memory:');

import { createApp } from '../../src/server/app.js';
import { isOneStep } from '../../src/server/games/wordladder/bfs.js';
import { LADDER_WORD_SET } from '../../src/server/games/wordladder/words.js';

let app: Express;

beforeAll(() => { app = createApp(); });
afterAll(() => { closeDb(); });

describe('Word Ladder API', () => {
  let gameId: string;

  it('POST /api/wordladder/start → 201, startWord/targetWord/currentWord/steps 반환', async () => {
    const res = await request(app).post('/api/wordladder/start').send({});
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('wordladder');
    expect(game['isActive']).toBe(true);
    expect(typeof game['startWord']).toBe('string');
    expect(typeof game['targetWord']).toBe('string');
    expect(typeof game['currentWord']).toBe('string');
    expect(Array.isArray(game['steps'])).toBe(true);
    gameId = game['id'] as string;
  });

  it('GET /api/wordladder/:id → 200, 상태 반환', async () => {
    const res = await request(app).get(`/api/wordladder/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.data['id']).toBe(gameId);
  });

  it('POST /api/wordladder/:id/guess 유효한 1단계 단어 → 200, stepsCount 증가', async () => {
    const { wordLadderService } = await import('../../src/server/games/wordladder/wordladder.service.js');
    const { wordLadderRepository } = await import('../../src/server/games/wordladder/wordladder.repository.js');
    const session = wordLadderService.createGame();
    wordLadderRepository.save(session);
    const { startWord } = session.state as { startWord: string; targetWord: string; currentWord: string; steps: string[] };
    const oneStep = [...LADDER_WORD_SET].find(w => w !== startWord && isOneStep(startWord, w));
    if (!oneStep) return;

    const res = await request(app)
      .post(`/api/wordladder/${session.id}/guess`)
      .send({ input: oneStep });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.result['word']).toBe(oneStep);
    expect(res.body.data.result['stepsCount']).toBe(1);
    expect(typeof res.body.data.result['distanceToTarget']).toBe('number');
  });

  it('POST /api/wordladder/:id/guess 유효하지 않은 단어 → 400 INVALID_WORD', async () => {
    const { wordLadderService } = await import('../../src/server/games/wordladder/wordladder.service.js');
    const { wordLadderRepository } = await import('../../src/server/games/wordladder/wordladder.repository.js');
    const session = wordLadderService.createGame();
    wordLadderRepository.save(session);

    const res = await request(app)
      .post(`/api/wordladder/${session.id}/guess`)
      .send({ input: 'XZQWJ' });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('INVALID_WORD');
  });

  it('POST /api/wordladder/:id/guess 2단계 단어 → 400 NOT_ONE_STEP', async () => {
    const { wordLadderService } = await import('../../src/server/games/wordladder/wordladder.service.js');
    const { wordLadderRepository } = await import('../../src/server/games/wordladder/wordladder.repository.js');
    const session = wordLadderService.createGame();
    wordLadderRepository.save(session);
    const { startWord } = session.state as { startWord: string };
    const twoStep = [...LADDER_WORD_SET].find(w => w !== startWord && !isOneStep(startWord, w));
    if (!twoStep) return;

    const res = await request(app)
      .post(`/api/wordladder/${session.id}/guess`)
      .send({ input: twoStep });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('NOT_ONE_STEP');
  });

  it('GET /api/wordladder/nonexistent → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/wordladder/nonexistent-id');
    expect(res.status).toBe(404);
    expect(res.body.error['code']).toBe('GAME_NOT_FOUND');
  });
});
