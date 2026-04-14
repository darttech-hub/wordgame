import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

import { setDbPath, closeDb } from '../../src/server/db.js';
setDbPath(':memory:');

import { createApp } from '../../src/server/app.js';
import type { CryptogramState } from '../../src/shared/types.js';

let app: Express;

beforeAll(() => { app = createApp(); });
afterAll(() => { closeDb(); });

describe('Cryptogram API', () => {
  it('POST /api/cryptogram/start → 201, cipherText/playerMapping/uniqueCipherLetters 반환', async () => {
    const res = await request(app).post('/api/cryptogram/start').send({});
    expect(res.status).toBe(201);
    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('cryptogram');
    expect(typeof game['cipherText']).toBe('string');
    expect(game['playerMapping']).toEqual({});
    expect(Array.isArray(game['uniqueCipherLetters'])).toBe(true);
    expect(game['hintCount']).toBe(3);
    expect(game['solution']).toBeUndefined();
  });

  it('POST /api/cryptogram/:id/guess 올바른 매핑 → 200, isCorrect=true', async () => {
    const { cryptogramService } = await import('../../src/server/games/cryptogram/cryptogram.service.js');
    const { cryptogramRepository } = await import('../../src/server/games/cryptogram/cryptogram.repository.js');
    const session = cryptogramService.createGame();
    cryptogramRepository.save(session);
    const state = session.state as CryptogramState;
    const cl = state.uniqueCipherLetters[0]!;
    const plain = state.cipherToPlain[cl]!;

    const res = await request(app)
      .post(`/api/cryptogram/${session.id}/guess`)
      .send({ input: `${cl}=${plain}` });

    expect(res.status).toBe(200);
    expect(res.body.data.result['isCorrect']).toBe(true);
    expect(res.body.data.result['filledCount']).toBe(1);
  });

  it('POST /api/cryptogram/:id/guess 잘못된 형식 → 400 INVALID_INPUT', async () => {
    const { cryptogramService } = await import('../../src/server/games/cryptogram/cryptogram.service.js');
    const { cryptogramRepository } = await import('../../src/server/games/cryptogram/cryptogram.repository.js');
    const session = cryptogramService.createGame();
    cryptogramRepository.save(session);

    const res = await request(app)
      .post(`/api/cryptogram/${session.id}/guess`)
      .send({ input: 'INVALID' });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('INVALID_INPUT');
  });

  it('POST /api/cryptogram/:id/hint → 200, hintCount 감소, revealedLetters 증가', async () => {
    const { cryptogramService } = await import('../../src/server/games/cryptogram/cryptogram.service.js');
    const { cryptogramRepository } = await import('../../src/server/games/cryptogram/cryptogram.repository.js');
    const session = cryptogramService.createGame();
    cryptogramRepository.save(session);

    const res = await request(app)
      .post(`/api/cryptogram/${session.id}/hint`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data['hintCount']).toBe(2);
    expect(res.body.data['cipherLetter']).toBeDefined();
    expect(res.body.data['plainLetter']).toBeDefined();
  });

  it('POST /api/cryptogram/:id/check → 200, errorLetters 반환', async () => {
    const { cryptogramService } = await import('../../src/server/games/cryptogram/cryptogram.service.js');
    const { cryptogramRepository } = await import('../../src/server/games/cryptogram/cryptogram.repository.js');
    const session = cryptogramService.createGame();
    cryptogramRepository.save(session);
    const state = session.state as CryptogramState;
    const cl = state.uniqueCipherLetters[0]!;
    const correctPlain = state.cipherToPlain[cl]!;
    const wrongPlain = correctPlain === 'A' ? 'B' : 'A';

    // Submit a wrong mapping first
    await request(app)
      .post(`/api/cryptogram/${session.id}/guess`)
      .send({ input: `${cl}=${wrongPlain}` });

    const res = await request(app)
      .post(`/api/cryptogram/${session.id}/check`)
      .send({});

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data['errorLetters'])).toBe(true);
    expect(res.body.data['errorLetters']).toContain(cl);
  });

  it('GET /api/cryptogram/nonexistent → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/cryptogram/nonexistent-id');
    expect(res.status).toBe(404);
    expect(res.body.error['code']).toBe('GAME_NOT_FOUND');
  });
});
