import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

import { setDbPath, closeDb } from '../../src/server/db.js';
setDbPath(':memory:');

import { createApp } from '../../src/server/app.js';
import type { BoggleState } from '../../src/shared/types.js';

let app: Express;

beforeAll(() => { app = createApp(); });
afterAll(() => { closeDb(); });

describe('Boggle API', () => {
  it('POST /api/boggle/start → 201, grid/foundWords/totalScore/timeLeft 반환', async () => {
    const res = await request(app).post('/api/boggle/start').send({});
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('boggle');
    expect(game['isActive']).toBe(true);
    expect(Array.isArray(game['grid'])).toBe(true);
    expect((game['grid'] as unknown[][]).length).toBe(4);
    expect(game['foundWords']).toEqual([]);
    expect(game['totalScore']).toBe(0);
    expect(typeof game['timeLeft']).toBe('number');
    expect(game['totalValidWords']).toBeGreaterThan(0);
  });

  it('POST /api/boggle/:id/guess 유효한 단어 → 200, score 반환', async () => {
    const { boggleService } = await import('../../src/server/games/boggle/boggle.service.js');
    const { boggleRepository } = await import('../../src/server/games/boggle/boggle.repository.js');
    const session = boggleService.createGame();
    boggleRepository.save(session);
    const state = session.state as BoggleState;
    const word = state.validWords[0]!;

    const res = await request(app)
      .post(`/api/boggle/${session.id}/guess`)
      .send({ input: word });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.result['word']).toBe(word);
    expect(res.body.data.result['score']).toBeGreaterThan(0);
    expect(res.body.data.result['totalScore']).toBeGreaterThan(0);
  });

  it('POST /api/boggle/:id/guess 이미 찾은 단어 → 400 ALREADY_FOUND', async () => {
    const { boggleService } = await import('../../src/server/games/boggle/boggle.service.js');
    const { boggleRepository } = await import('../../src/server/games/boggle/boggle.repository.js');
    const session = boggleService.createGame();
    boggleRepository.save(session);
    const state = session.state as BoggleState;
    const word = state.validWords[0]!;

    await request(app).post(`/api/boggle/${session.id}/guess`).send({ input: word });
    const res = await request(app).post(`/api/boggle/${session.id}/guess`).send({ input: word });
    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('ALREADY_FOUND');
  });

  it('POST /api/boggle/:id/guess 격자에 없는 단어 → 400 INVALID_WORD', async () => {
    const { boggleService } = await import('../../src/server/games/boggle/boggle.service.js');
    const { boggleRepository } = await import('../../src/server/games/boggle/boggle.repository.js');
    const session = boggleService.createGame();
    boggleRepository.save(session);

    const res = await request(app)
      .post(`/api/boggle/${session.id}/guess`)
      .send({ input: 'ZZZZZ' });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('INVALID_WORD');
  });

  it('POST /api/boggle/:id/finish → 200, allValidWords 공개', async () => {
    const { boggleService } = await import('../../src/server/games/boggle/boggle.service.js');
    const { boggleRepository } = await import('../../src/server/games/boggle/boggle.repository.js');
    const session = boggleService.createGame();
    boggleRepository.save(session);
    const state = session.state as BoggleState;
    const word = state.validWords[0]!;
    await request(app).post(`/api/boggle/${session.id}/guess`).send({ input: word });

    const res = await request(app).post(`/api/boggle/${session.id}/finish`).send({});
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data['allValidWords'])).toBe(true);
    expect(res.body.data['totalScore']).toBeGreaterThan(0);
  });

  it('GET /api/boggle/nonexistent → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/boggle/nonexistent-id');
    expect(res.status).toBe(404);
    expect(res.body.error['code']).toBe('GAME_NOT_FOUND');
  });
});
