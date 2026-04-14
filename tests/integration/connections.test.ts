/**
 * Connections API 통합 테스트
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
import type { ConnectionsState } from '../../src/shared/types.js';

let app: Express;

beforeAll(() => {
  app = createApp();
});

afterAll(() => {
  closeDb();
});

describe('Connections API', () => {
  let gameId: string;
  let groups: Array<{ category: string; words: string[]; color: string }>;

  it('POST /api/connections/start → 201, shuffledWords 16개, attemptsLeft=4', async () => {
    const res = await request(app).post('/api/connections/start').send({});
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const game = res.body.data as Record<string, unknown>;
    expect(game['gameType']).toBe('connections');
    expect(game['isActive']).toBe(true);
    expect(Array.isArray(game['shuffledWords'])).toBe(true);
    expect((game['shuffledWords'] as string[]).length).toBe(16);
    expect(game['attemptsLeft']).toBe(4);
    expect(Array.isArray(game['solvedGroups'])).toBe(true);
    expect(game['solvedGroups']).toHaveLength(0);

    gameId = game['id'] as string;
  });

  it('GET /api/connections/:id → 200, 상태 반환', async () => {
    const res = await request(app).get(`/api/connections/${gameId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data['id']).toBe(gameId);
    expect(res.body.data['shuffledWords']).toBeDefined();
    expect(Array.isArray(res.body.data['solvedGroupDetails'])).toBe(true);
  });

  it('POST /api/connections/:id/guess 정답 → correct=true, category, color 반환', async () => {
    // We need to know a valid group — start a new game and inspect service directly
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;
    const group0 = state.groups[0]!;

    const res = await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: group0.words.join(',') });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.result['correct']).toBe(true);
    expect(res.body.data.result['category']).toBe(group0.category);
    expect(res.body.data.result['color']).toBe(group0.color);
    expect(res.body.data.result['oneAway']).toBe(false);
    expect(Array.isArray(res.body.data.result['solvedGroups'])).toBe(true);

    groups = state.groups;
  });

  it('POST /api/connections/:id/guess 오답 → correct=false, attemptsLeft 감소', async () => {
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;

    const wrongWords = [
      state.groups[0]!.words[0]!,
      state.groups[1]!.words[0]!,
      state.groups[2]!.words[0]!,
      state.groups[3]!.words[0]!,
    ];

    const res = await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: wrongWords.join(',') });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.result['correct']).toBe(false);
    expect(res.body.data.result['attemptsLeft']).toBe(3);
  });

  it('POST /api/connections/:id/guess One Away → oneAway=true', async () => {
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;

    // 3 from group[0], 1 from group[1]
    const words = [
      state.groups[0]!.words[0]!,
      state.groups[0]!.words[1]!,
      state.groups[0]!.words[2]!,
      state.groups[1]!.words[0]!,
    ];

    const res = await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: words.join(',') });

    expect(res.status).toBe(200);
    expect(res.body.data.result['oneAway']).toBe(true);
    expect(res.body.data.result['correct']).toBe(false);
  });

  it('POST /api/connections/:id/guess 3개 선택 → 400 WRONG_COUNT', async () => {
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;

    const words = state.groups[0]!.words.slice(0, 3);

    const res = await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: words.join(',') });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('WRONG_COUNT');
  });

  it('POST /api/connections/:id/guess 이미 맞힌 단어 포함 → 400 ALREADY_SOLVED', async () => {
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;
    const group0 = state.groups[0]!;
    const group1 = state.groups[1]!;

    // Solve group0
    await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: group0.words.join(',') });

    // Try to include a word from group0 in next guess
    const words = [
      group0.words[0]!,
      group1.words[0]!,
      group1.words[1]!,
      group1.words[2]!,
    ];

    const res = await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: words.join(',') });

    expect(res.status).toBe(400);
    expect(res.body.error['code']).toBe('ALREADY_SOLVED');
  });

  it('GET /api/connections/:id → shuffledWords, solvedGroupDetails 반환', async () => {
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;

    // Solve one group
    await request(app)
      .post(`/api/connections/${session.id}/guess`)
      .send({ input: state.groups[0]!.words.join(',') });

    const res = await request(app).get(`/api/connections/${session.id}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data['shuffledWords'])).toBe(true);
    expect(Array.isArray(res.body.data['solvedGroupDetails'])).toBe(true);
    expect(res.body.data['solvedGroupDetails']).toHaveLength(1);
  });

  it('게임 존재하지 않으면 → 404 GAME_NOT_FOUND', async () => {
    const res = await request(app).get('/api/connections/nonexistent-id');
    expect(res.status).toBe(404);
    expect(res.body.error['code']).toBe('GAME_NOT_FOUND');
  });

  it('4그룹 모두 맞히면 → isWon=true, allGroups 공개', async () => {
    const { connectionsService } = await import('../../src/server/games/connections/connections.service.js');
    const { connectionsRepository } = await import('../../src/server/games/connections/connections.repository.js');

    const session = connectionsService.createGame();
    connectionsRepository.save(session);
    const state = session.state as ConnectionsState;

    for (const group of state.groups) {
      await request(app)
        .post(`/api/connections/${session.id}/guess`)
        .send({ input: group.words.join(',') });
    }

    const res = await request(app).get(`/api/connections/${session.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data['isWon']).toBe(true);
    expect(res.body.data['isActive']).toBe(false);
    expect(res.body.data['allGroups']).toBeDefined();
    expect((res.body.data['allGroups'] as unknown[]).length).toBe(4);
  });
});
