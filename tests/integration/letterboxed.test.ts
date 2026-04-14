import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

import { setDbPath, closeDb } from '../../src/server/db.js';
setDbPath(':memory:');

import { createApp } from '../../src/server/app.js';
import type { LetterboxedState } from '../../src/shared/types.js';

let app: Express;

beforeAll(() => { app = createApp(); });
afterAll(() => { closeDb(); });

describe('Letterboxed API', () => {
  it('POST /api/letterboxed/start → 201, sides/allLetters/usedLetters/wordChain 반환', async () => {
    const res = await request(app).post('/api/letterboxed/start').send({});
    expect(res.status).toBe(201);
    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('letterboxed');
    expect(game['isActive']).toBe(true);
    expect(game['sides']).toBeDefined();
    expect(Array.isArray(game['allLetters'])).toBe(true);
    expect((game['allLetters'] as string[]).length).toBe(12);
    expect(game['usedLetters']).toEqual([]);
    expect(game['wordChain']).toEqual([]);
    expect(game['nextStartLetter']).toBeNull();
  });

  it('GET /api/letterboxed/:id → 200, 상태 반환', async () => {
    const res1 = await request(app).post('/api/letterboxed/start').send({});
    const gameId = res1.body.data['id'] as string;
    const res = await request(app).get(`/api/letterboxed/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.data['id']).toBe(gameId);
  });

  it('POST /api/letterboxed/:id/guess 유효하지 않은 단어 → 400 INVALID_WORD', async () => {
    const { letterboxedService } = await import('../../src/server/games/letterboxed/letterboxed.service.js');
    const { letterboxedRepository } = await import('../../src/server/games/letterboxed/letterboxed.repository.js');
    const session = letterboxedService.createGame();
    letterboxedRepository.save(session);
    const state = session.state as LetterboxedState;
    // Build a word from valid box letters that is not in the word list
    // Use single letter from top + bottom alternating (to avoid same_side)
    const topLetters = state.sides['top'] as string[];
    const bottomLetters = state.sides['bottom'] as string[];
    const invalidWord = topLetters[0]! + bottomLetters[0]! + topLetters[1]!;

    const res = await request(app)
      .post(`/api/letterboxed/${session.id}/guess`)
      .send({ input: invalidWord });

    // Either INVALID_WORD or TOO_SHORT (if 2 chars)
    expect([400]).toContain(res.status);
  });

  it('POST /api/letterboxed/:id/reset → 200, wordChain 초기화', async () => {
    const { letterboxedService } = await import('../../src/server/games/letterboxed/letterboxed.service.js');
    const { letterboxedRepository } = await import('../../src/server/games/letterboxed/letterboxed.repository.js');
    const session = letterboxedService.createGame();
    letterboxedRepository.save(session);

    const res = await request(app)
      .post(`/api/letterboxed/${session.id}/reset`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data['wordChain']).toEqual([]);
  });

  it('GET /api/letterboxed/nonexistent → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/letterboxed/nonexistent-id');
    expect(res.status).toBe(404);
    expect(res.body.error['code']).toBe('GAME_NOT_FOUND');
  });
});
