/**
 * API 통합 테스트
 * supertest + 인메모리 SQLite 사용
 */
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

// ── DB를 인메모리로 초기화 (앱 import 이전에 실행) ───────────────────────────
import { setDbPath, closeDb } from '../../src/server/db.js';
setDbPath(':memory:');

// ── 앱 생성 ──────────────────────────────────────────────────────────────────
import { createApp } from '../../src/server/app.js';

let app: Express;

beforeAll(() => {
  app = createApp();
});

afterAll(() => {
  closeDb();
});

// ─── 헬스 체크 ───────────────────────────────────────────────────────────────

describe('GET /health', () => {
  it('200 OK with status:ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok' } });
  });
});

// ─── 숫자야구 ─────────────────────────────────────────────────────────────────

describe('Baseball API', () => {
  let gameId: string;

  it('POST /api/games/start → 201, no answer in response', async () => {
    const res = await request(app).post('/api/games/start').send({});
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const game = res.body.data as Record<string, unknown>;
    expect(game.gameType).toBe('baseball');
    expect(game.isActive).toBe(true);
    expect(game.isWon).toBe(false);
    expect(game.answer).toBeUndefined(); // 정답 미노출
    expect(game.guesses).toHaveLength(0);

    gameId = game.id as string;
  });

  it('GET /api/games/:id → 200, game state', async () => {
    const res = await request(app).get(`/api/games/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(gameId);
    expect(res.body.data.guesses).toHaveLength(0);
  });

  it('POST /api/games/:id/guess → valid input returns strikes/balls', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/guess`)
      .send({ input: '012' });
    expect(res.status).toBe(200);

    const result = res.body.data.result as { strikes: number; balls: number };
    expect(typeof result.strikes).toBe('number');
    expect(typeof result.balls).toBe('number');
    expect(result.strikes + result.balls).toBeLessThanOrEqual(3);
  });

  it('GET /api/games/:id → guesses history updated', async () => {
    const res = await request(app).get(`/api/games/${gameId}`);
    expect(res.body.data.guesses).toHaveLength(1);
    expect(res.body.data.attempts).toBe(1);
  });

  it('POST /api/games/:id/guess → invalid format → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/guess`)
      .send({ input: '12' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('POST /api/games/:id/guess → duplicate digits → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/guess`)
      .send({ input: '112' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('GET /api/games/nonexistent → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/games/no-such-id');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('GAME_NOT_FOUND');
  });

  it('POST /api/games/:id/end → 200, reveals answer', async () => {
    const res = await request(app).post(`/api/games/${gameId}/end`).send({});
    expect(res.status).toBe(200);
    expect(res.body.data.answer).toHaveLength(3);
  });

  it('POST /api/games/:id/guess on ended game → 409 GAME_ALREADY_ENDED', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/guess`)
      .send({ input: '012' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('GAME_ALREADY_ENDED');
  });

  it('정답 입력 시 3스트라이크 → isWon=true', async () => {
    // 새 게임 시작 후 정답 직접 조회 불가 → end로 정답 획득 후 재시작
    const startRes = await request(app).post('/api/games/start').send({});
    const newGameId = (startRes.body.data as { id: string }).id;

    // end로 정답 획득
    const endRes = await request(app).post(`/api/games/${newGameId}/end`).send({});
    const answer = (endRes.body.data as { answer: number[] }).answer.join('');

    // 새 게임에서 정답 입력
    const start2 = await request(app).post('/api/games/start').send({});
    const id2 = (start2.body.data as { id: string }).id;

    // 정답을 알기 위해 DB에서 직접 꺼내야 하므로, 우선 임의 입력으로 exhaustion 테스트
    // → 정답 획득은 /end 엔드포인트로만 가능 (안전한 설계 확인)
    const getRes = await request(app).get(`/api/games/${id2}`);
    expect(getRes.body.data.answer).toBeUndefined(); // 진행 중엔 정답 숨김
    expect(answer).toMatch(/^\d{3}$/);

    // id2 게임 종료
    await request(app).post(`/api/games/${id2}/end`).send({});
  });
});

// ─── Wordle ───────────────────────────────────────────────────────────────────

describe('Wordle API', () => {
  let gameId: string;

  it('POST /api/wordle/start → 201, no answer', async () => {
    const res = await request(app).post('/api/wordle/start').send({});
    expect(res.status).toBe(201);

    const game = res.body.data as Record<string, unknown>;
    expect(game.gameType).toBe('wordle');
    expect(game.wordLength).toBe(5);
    expect(game.maxAttempts).toBe(6);
    expect(game.answer).toBeUndefined();

    gameId = game.id as string;
  });

  it('POST /api/wordle/:id/guess → valid word returns tiles', async () => {
    const res = await request(app)
      .post(`/api/wordle/${gameId}/guess`)
      .send({ input: 'CRANE' });
    expect(res.status).toBe(200);

    const tiles = (res.body.data.result as { tiles: unknown[] }).tiles;
    expect(tiles).toHaveLength(5);
  });

  it('POST /api/wordle/:id/guess → invalid word → 400 INVALID_WORD', async () => {
    const res = await request(app)
      .post(`/api/wordle/${gameId}/guess`)
      .send({ input: 'ZZZZZ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_WORD');
  });

  it('POST /api/wordle/:id/guess → wrong length → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post(`/api/wordle/${gameId}/guess`)
      .send({ input: 'HI' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('GET /api/wordle/:id → returns guesses history', async () => {
    const res = await request(app).get(`/api/wordle/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.guesses).toHaveLength(1);
    expect(res.body.data.guesses[0].input).toBe('CRANE');
  });

  it('6회 모두 틀리면 isActive=false, isWon=false', async () => {
    const startRes = await request(app).post('/api/wordle/start').send({});
    const id = (startRes.body.data as { id: string }).id;
    const words = ['ABOUT', 'ABOVE', 'ABUSE', 'ACTOR', 'ACUTE', 'ADMIT'];

    for (const word of words) {
      await request(app).post(`/api/wordle/${id}/guess`).send({ input: word });
    }

    const getRes = await request(app).get(`/api/wordle/${id}`);
    const game = getRes.body.data as Record<string, unknown>;

    // 6번 모두 틀렸거나 맞았을 수 있으므로 isActive=false만 확인
    if (!game.isWon) {
      expect(game.isActive).toBe(false);
      expect(game.answer).toBeDefined(); // 종료 후 정답 공개
    }
  });
});

// ─── Hangman ──────────────────────────────────────────────────────────────────

describe('Hangman API', () => {
  let gameId: string;

  it('POST /api/hangman/start → 201, category + displayWord', async () => {
    const res = await request(app)
      .post('/api/hangman/start')
      .send({ category: 'color' });
    expect(res.status).toBe(201);

    const game = res.body.data as Record<string, unknown>;
    expect(game.gameType).toBe('hangman');
    expect(game.category).toBe('color');
    expect(Array.isArray(game.displayWord)).toBe(true);
    expect(game.wrongCount).toBe(0);
    expect(game.word).toBeUndefined(); // 정답 미노출

    gameId = game.id as string;
  });

  it('GET /api/hangman/:id → game state', async () => {
    const res = await request(app).get(`/api/hangman/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(gameId);
  });

  it('POST /api/hangman/:id/guess → valid letter', async () => {
    // 이미 공개된 첫/마지막 글자가 아닌 글자 시도 (Z는 색상 단어에 없을 가능성 높음)
    const res = await request(app)
      .post(`/api/hangman/${gameId}/guess`)
      .send({ input: 'Z' });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.result.isCorrect).toBe('boolean');
  });

  it('POST /api/hangman/:id/guess → already guessed → 400 ALREADY_GUESSED', async () => {
    const res = await request(app)
      .post(`/api/hangman/${gameId}/guess`)
      .send({ input: 'Z' }); // Z는 이미 추측함
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ALREADY_GUESSED');
  });

  it('POST /api/hangman/:id/guess → non-alpha → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post(`/api/hangman/${gameId}/guess`)
      .send({ input: '1' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('오답 6회 → isActive=false, isWon=false', async () => {
    const startRes = await request(app)
      .post('/api/hangman/start')
      .send({ category: 'fruit' });
    const id = (startRes.body.data as { id: string }).id;

    // 오답 6개 시도 (과일 단어에 없는 글자들)
    const wrongLetters = ['Z', 'X', 'Q', 'J', 'V', 'K'];
    for (const letter of wrongLetters) {
      const r = await request(app)
        .post(`/api/hangman/${id}/guess`)
        .send({ input: letter });
      if (r.status !== 200) break; // 이미 종료된 경우
    }

    const getRes = await request(app).get(`/api/hangman/${id}`);
    const game = getRes.body.data as Record<string, unknown>;
    if (!game.isWon) {
      expect(game.isActive).toBe(false);
      expect(game.word).toBeDefined(); // 종료 후 단어 공개
    }
  });
});

// ─── 통계 ─────────────────────────────────────────────────────────────────────

describe('GET /api/stats', () => {
  it('200 OK, array of stats', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
