import { describe, it, expect } from 'vitest';
import { baseballService } from '../../src/server/games/baseball/baseball.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { BaseballState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('BaseballService', () => {
  describe('createGame', () => {
    it('3자리 중복 없는 숫자를 정답으로 생성한다', () => {
      const session = baseballService.createGame();
      const state = session.state as BaseballState;

      expect(session.gameType).toBe('baseball');
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.attempts).toBe(0);

      expect(state.answer).toHaveLength(3);
      expect(new Set(state.answer).size).toBe(3);
      state.answer.forEach(d => {
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(9);
      });
    });

    it('매번 다른 ID를 생성한다', () => {
      const s1 = baseballService.createGame();
      const s2 = baseballService.createGame();
      expect(s1.id).not.toBe(s2.id);
    });
  });

  describe('submitGuess', () => {
    it('정답 입력 시 3스트라이크 반환 + 게임 종료', () => {
      const session = baseballService.createGame();
      const state = session.state as BaseballState;
      const input = state.answer.join('');

      const result = baseballService.submitGuess(session, input);

      expect(result.isCorrect).toBe(true);
      expect(result.isGameOver).toBe(true);
      expect(result.result).toMatchObject({ strikes: 3, balls: 0 });
      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(true);
      expect(session.attempts).toBe(1);
    });

    it('스트라이크와 볼을 정확히 계산한다', () => {
      // 123 → 3S 0B
      const s1 = baseballService.createGame();
      (s1.state as BaseballState).answer = [1, 2, 3];
      expect(baseballService.submitGuess(s1, '123').result).toMatchObject({ strikes: 3, balls: 0 });

      // 132 → 1S 2B
      const s2 = baseballService.createGame();
      (s2.state as BaseballState).answer = [1, 2, 3];
      expect(baseballService.submitGuess(s2, '132').result).toMatchObject({ strikes: 1, balls: 2 });

      // 456 → 0S 0B
      const s3 = baseballService.createGame();
      (s3.state as BaseballState).answer = [1, 2, 3];
      expect(baseballService.submitGuess(s3, '456').result).toMatchObject({ strikes: 0, balls: 0 });
    });

    it('시도 횟수가 누적된다', () => {
      const session = baseballService.createGame();
      (session.state as BaseballState).answer = [1, 2, 3];
      baseballService.submitGuess(session, '456');
      baseballService.submitGuess(session, '789');
      expect(session.attempts).toBe(2);
    });

    it('잘못된 입력 형식에 INVALID_INPUT 오류', () => {
      const session = baseballService.createGame();
      expectCode(() => baseballService.submitGuess(session, '12'), 'INVALID_INPUT');
      expectCode(() => baseballService.submitGuess(session, 'abc'), 'INVALID_INPUT');
      expectCode(() => baseballService.submitGuess(session, '1234'), 'INVALID_INPUT');
    });

    it('중복 숫자 입력에 INVALID_INPUT 오류', () => {
      const session = baseballService.createGame();
      expectCode(() => baseballService.submitGuess(session, '112'), 'INVALID_INPUT');
      expectCode(() => baseballService.submitGuess(session, '111'), 'INVALID_INPUT');
    });
  });
});
