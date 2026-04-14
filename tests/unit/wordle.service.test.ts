import { describe, it, expect } from 'vitest';
import { wordleService } from '../../src/server/games/wordle/wordle.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { WordleState, WordleTile } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

function makeSession(answer: string) {
  const session = wordleService.createGame();
  (session.state as WordleState).answer = answer;
  return session;
}

function getTiles(session: ReturnType<typeof makeSession>, guess: string) {
  const result = wordleService.submitGuess(session, guess);
  return result.result['tiles'] as WordleTile[];
}

describe('WordleService', () => {
  describe('createGame', () => {
    it('5글자 영단어를 정답으로 생성한다', () => {
      const session = wordleService.createGame();
      const state = session.state as WordleState;

      expect(session.gameType).toBe('wordle');
      expect(session.isActive).toBe(true);
      expect(state.answer).toHaveLength(5);
      expect(state.wordLength).toBe(5);
      expect(state.maxAttempts).toBe(6);
    });
  });

  describe('submitGuess - 채점 로직', () => {
    it('정답과 완전 일치 시 모두 correct', () => {
      const session = makeSession('CRANE');
      // CRANE은 word list에 없으므로 정답을 CRANE으로 하되 guess는 list에 있는 CRANE
      // CRANE이 list에 없으면 GRACE 사용
      const tiles = getTiles(session, 'CRANE');
      tiles.forEach(t => expect(t.status).toBe('correct'));
    });

    it('글자는 있지만 위치가 다르면 present — OCEAN으로 테스트', () => {
      // CRANE(정답): C(0) R(1) A(2) N(3) E(4)
      // OCEAN(추측): O(0) C(1) E(2) A(3) N(4)
      // O→absent, C→present, E→present, A→present, N→present
      const session = makeSession('CRANE');
      const tiles = getTiles(session, 'OCEAN');

      expect(tiles[0].status).toBe('absent');  // O
      expect(tiles[1].status).toBe('present'); // C (있지만 위치 틀림)
      expect(tiles[3].status).toBe('present'); // A (있지만 위치 틀림)
      expect(tiles[4].status).toBe('present'); // N (있지만 위치 틀림)
    });

    it('정답에 없는 글자는 absent — LIGHT로 테스트', () => {
      // CRANE: C, R, A, N, E — LIGHT(L,I,G,H,T)는 겹치는 글자 없음
      const session = makeSession('CRANE');
      const tiles = getTiles(session, 'LIGHT');
      tiles.forEach(t => expect(t.status).toBe('absent'));
    });

    it('중복 글자 처리 — 초과 글자는 absent (SPEED vs CRANE)', () => {
      // CRANE에는 E 1개, SPEED에는 E 2개
      // CRANE: C(0) R(1) A(2) N(3) E(4)
      // SPEED: S(0) P(1) E(2) E(3) D(4)
      const session = makeSession('CRANE');
      const tiles = getTiles(session, 'SPEED');
      const eStatuses = tiles.filter(t => t.letter === 'E').map(t => t.status);
      // E가 정답에 1개이므로 present/correct 합계는 최대 1
      const matchCount = eStatuses.filter(s => s !== 'absent').length;
      expect(matchCount).toBeLessThanOrEqual(1);
    });

    it('정답 입력 시 isCorrect=true, 게임 종료', () => {
      const session = makeSession('CRANE');
      const result = wordleService.submitGuess(session, 'CRANE');
      expect(result.isCorrect).toBe(true);
      expect(result.isGameOver).toBe(true);
      expect(session.isWon).toBe(true);
    });

    it('6회 소진 시 게임 종료 (패배)', () => {
      const session = makeSession('CRANE');
      for (let i = 0; i < 6; i++) {
        wordleService.submitGuess(session, 'BEACH');
      }
      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(false);
    });

    it('유효하지 않은 단어에 INVALID_WORD 오류', () => {
      const session = makeSession('CRANE');
      expectCode(() => wordleService.submitGuess(session, 'ZZZZZ'), 'INVALID_WORD');
    });

    it('5글자가 아닌 입력에 INVALID_INPUT 오류', () => {
      const session = makeSession('CRANE');
      expectCode(() => wordleService.submitGuess(session, 'ABC'), 'INVALID_INPUT');
      expectCode(() => wordleService.submitGuess(session, 'TOOLONG'), 'INVALID_INPUT');
    });
  });
});
