/**
 * Word Chain API 통합 테스트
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
import { wordChainService } from '../../src/server/games/wordchain/wordchain.service.js';
import { CHAIN_WORD_SET } from '../../src/server/games/wordchain/words.js';
import type { WordChainState } from '../../src/shared/types.js';

let app: Express;

beforeAll(() => {
  app = createApp();
});

afterAll(() => {
  closeDb();
});

describe('Word Chain API', () => {
  let gameId: string;
  let lastWord: string;
  let nextLetter: string;

  it('POST /api/wordchain/start → 201, 게임 필드 반환', async () => {
    const res = await request(app).post('/api/wordchain/start').send({});
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('wordchain');
    expect(game['isActive']).toBe(true);
    expect(typeof game['startWord']).toBe('string');
    expect(typeof game['nextStartLetter']).toBe('string');
    expect(typeof game['timeLeft']).toBe('number');

    gameId = game['id'] as string;
    lastWord = game['lastWord'] as string;
    nextLetter = game['nextStartLetter'] as string;
  });

  it('GET /api/wordchain/:id → 200, 상태 반환', async () => {
    const res = await request(app).get(`/api/wordchain/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.data['id']).toBe(gameId);
  });

  it('POST /api/wordchain/:id/guess 체인 성공 → chainLength=1', async () => {
    // nextLetter로 시작하는 유효 단어 찾기
    const nextWord = [...CHAIN_WORD_SET].find(
      w => w[0] === nextLetter && w !== lastWord && w.length >= 3,
    );
    if (!nextWord) {
      // 해당 글자로 시작하는 단어가 없으면 스킵
      return;
    }

    const res = await request(app)
      .post(`/api/wordchain/${gameId}/guess`)
      .send({ input: nextWord });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.result['chainLength']).toBe(1);
    expect(res.body.data.result['nextStartLetter']).toBe(nextWord[nextWord.length - 1]);

    // 다음 라운드를 위해 업데이트
    nextLetter = res.body.data.result['nextStartLetter'] as string;
    lastWord = nextWord;
  });

  it('POST /api/wordchain/:id/guess 체인 규칙 위반 → 400 CHAIN_BROKEN', async () => {
    // 다시 게임 시작
    const startRes = await request(app).post('/api/wordchain/start').send({});
    const newGameId = startRes.body.data['id'] as string;
    const newNextLetter = startRes.body.data['nextStartLetter'] as string;

    // 잘못된 글자로 시작하는 단어 찾기
    const wrongLetter = newNextLetter === 'A' ? 'B' : 'A';
    const wrongWord = [...CHAIN_WORD_SET].find(
      w => w[0] === wrongLetter && w.length >= 3,
    );
    if (!wrongWord) return;

    const res = await request(app)
      .post(`/api/wordchain/${newGameId}/guess`)
      .send({ input: wrongWord });
    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('CHAIN_BROKEN');
  });

  it('POST /api/wordchain/:id/guess 중복 단어 → 400 ALREADY_USED', async () => {
    const startRes = await request(app).post('/api/wordchain/start').send({});
    const newGameId = startRes.body.data['id'] as string;
    const newNextLetter = startRes.body.data['nextStartLetter'] as string;
    const newLastWord = startRes.body.data['lastWord'] as string;

    // 유효 단어 찾기
    const validWord = [...CHAIN_WORD_SET].find(
      w => w[0] === newNextLetter && w !== newLastWord && w.length >= 3,
    );
    if (!validWord) return;

    // 첫 번째 제출 성공
    await request(app)
      .post(`/api/wordchain/${newGameId}/guess`)
      .send({ input: validWord });

    // 방금 쓴 단어로 다시 시도 (nextLetter가 맞지 않을 수 있으므로 서버 상태 다시 조회)
    const stateRes = await request(app).get(`/api/wordchain/${newGameId}`);
    const currentNextLetter = stateRes.body.data['nextStartLetter'] as string;

    // 이미 사용한 단어와 같은 글자로 시작하는 경우에 중복 테스트
    if (validWord[0] === currentNextLetter) {
      const res = await request(app)
        .post(`/api/wordchain/${newGameId}/guess`)
        .send({ input: validWord });
      expect(res.status).toBe(400);
      expect(res.body.error['code']).toBe('ALREADY_USED');
    }
  });

  it('POST /api/wordchain/:id/giveup → isActive=false', async () => {
    const startRes = await request(app).post('/api/wordchain/start').send({});
    const giveUpId = startRes.body.data['id'] as string;

    const res = await request(app)
      .post(`/api/wordchain/${giveUpId}/giveup`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data['chainLength']).toBe('number');
    expect(Array.isArray(res.body.data['usedWords'])).toBe(true);

    // 상태 확인: isActive=false
    const stateRes = await request(app).get(`/api/wordchain/${giveUpId}`);
    expect(stateRes.body.data['isActive']).toBe(false);
  });

  it('POST /api/wordchain/:id/giveup 이미 종료된 게임 → 409', async () => {
    const startRes = await request(app).post('/api/wordchain/start').send({});
    const id = startRes.body.data['id'] as string;

    await request(app).post(`/api/wordchain/${id}/giveup`).send({});
    const res = await request(app).post(`/api/wordchain/${id}/giveup`).send({});
    expect(res.status).toBe(409);
  });

  it('getPublicView가 timeLeft를 올바르게 계산한다 (서비스 직접 호출)', () => {
    const session = wordChainService.createGame();
    const state = session.state as WordChainState;
    state.lastGuessAt = new Date(Date.now() - 10_000).toISOString();
    const view = wordChainService.getPublicView(session, []);
    expect(view['timeLeft']).toBeLessThanOrEqual(20);
    expect(view['timeLeft']).toBeGreaterThanOrEqual(19);
  });
});
