import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

import { setDbPath, closeDb } from '../../src/server/db.js';
setDbPath(':memory:');

import { createApp } from '../../src/server/app.js';
import type { WordSearchState } from '../../src/shared/types.js';
import { DIRECTION_DELTAS } from '../../src/server/games/wordsearch/grid.js';

let app: Express;

beforeAll(() => { app = createApp(); });
afterAll(() => { closeDb(); });

function getValidInput(placement: { startRow: number; startCol: number; word: string; direction: string }): string {
  const [dr, dc] = DIRECTION_DELTAS[placement.direction]!;
  const endR = placement.startRow + dr * (placement.word.length - 1);
  const endC = placement.startCol + dc * (placement.word.length - 1);
  return `${placement.startRow},${placement.startCol},${endR},${endC}`;
}

describe('Word Search API', () => {
  it('POST /api/wordsearch/start → 201, grid/hiddenWords/foundWords/hintCount 반환', async () => {
    const res = await request(app).post('/api/wordsearch/start').send({});
    expect(res.status).toBe(201);
    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('wordsearch');
    expect(Array.isArray(game['grid'])).toBe(true);
    expect((game['grid'] as unknown[][]).length).toBe(15);
    expect(Array.isArray(game['hiddenWords'])).toBe(true);
    expect(game['foundWords']).toEqual([]);
    expect(game['hintCount']).toBe(3);
    expect(game['placements']).toBeUndefined(); // not exposed during active game
  });

  it('POST /api/wordsearch/:id/guess 유효한 범위 → 200, word 반환', async () => {
    const { wordSearchService } = await import('../../src/server/games/wordsearch/wordsearch.service.js');
    const { wordSearchRepository } = await import('../../src/server/games/wordsearch/wordsearch.repository.js');
    const session = wordSearchService.createGame();
    wordSearchRepository.save(session);
    const state = session.state as WordSearchState;
    const placement = state.placements[0]!;
    const input = getValidInput(placement);

    const res = await request(app)
      .post(`/api/wordsearch/${session.id}/guess`)
      .send({ input });

    expect(res.status).toBe(200);
    expect(res.body.data.result['word']).toBe(placement.word);
    expect(res.body.data.result['foundCount']).toBe(1);
  });

  it('POST /api/wordsearch/:id/guess 잘못된 형식 → 400 INVALID_SELECTION', async () => {
    const { wordSearchService } = await import('../../src/server/games/wordsearch/wordsearch.service.js');
    const { wordSearchRepository } = await import('../../src/server/games/wordsearch/wordsearch.repository.js');
    const session = wordSearchService.createGame();
    wordSearchRepository.save(session);

    const res = await request(app)
      .post(`/api/wordsearch/${session.id}/guess`)
      .send({ input: '0,0,0' });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('INVALID_SELECTION');
  });

  it('POST /api/wordsearch/:id/hint → 200, hintCount 감소', async () => {
    const { wordSearchService } = await import('../../src/server/games/wordsearch/wordsearch.service.js');
    const { wordSearchRepository } = await import('../../src/server/games/wordsearch/wordsearch.repository.js');
    const session = wordSearchService.createGame();
    wordSearchRepository.save(session);

    const res = await request(app)
      .post(`/api/wordsearch/${session.id}/hint`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data['word']).toBeDefined();
    expect(typeof res.body.data['placement']).toBe('object');
    expect(res.body.data['hintCount']).toBe(2);
  });

  it('POST /api/wordsearch/:id/hint 힌트 소진 → 400 NO_HINTS_LEFT', async () => {
    const { wordSearchService } = await import('../../src/server/games/wordsearch/wordsearch.service.js');
    const { wordSearchRepository } = await import('../../src/server/games/wordsearch/wordsearch.repository.js');
    const session = wordSearchService.createGame();
    wordSearchRepository.save(session);

    for (let i = 0; i < 3; i++) {
      await request(app).post(`/api/wordsearch/${session.id}/hint`).send({});
    }
    const res = await request(app).post(`/api/wordsearch/${session.id}/hint`).send({});
    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('NO_HINTS_LEFT');
  });

  it('GET /api/wordsearch/nonexistent → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/wordsearch/nonexistent-id');
    expect(res.status).toBe(404);
    expect(res.body.error['code']).toBe('GAME_NOT_FOUND');
  });
});
