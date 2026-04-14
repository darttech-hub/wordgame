import { describe, it, expect } from 'vitest';
import { scrambleService, shuffleWord, calculateScore } from '../../src/server/games/scramble/scramble.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { ScrambleState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('ScrambleService', () => {
  describe('shuffleWord()', () => {
    it('글자 구성이 동일하다', () => {
      const word = 'PLANET';
      const shuffled = shuffleWord(word);
      expect(shuffled.split('').sort().join('')).toBe(word.split('').sort().join(''));
    });

    it('원본과 다르다 (단어가 충분히 길 때)', () => {
      // 반복 시도로 적어도 한 번은 다른 결과가 나와야 한다
      let foundDifferent = false;
      for (let i = 0; i < 20; i++) {
        const result = shuffleWord('DOLPHIN');
        if (result !== 'DOLPHIN') {
          foundDifferent = true;
          break;
        }
      }
      expect(foundDifferent).toBe(true);
    });

    it('길이가 동일하다', () => {
      const word = 'CALENDAR';
      const shuffled = shuffleWord(word);
      expect(shuffled.length).toBe(word.length);
    });
  });

  describe('calculateScore()', () => {
    it('힌트 없이 빠르게 풀면 높은 점수', () => {
      const createdAt = new Date(Date.now() - 5_000).toISOString(); // 5초 경과
      const score = calculateScore(createdAt, 0);
      expect(score).toBeGreaterThanOrEqual(95); // 100 - 5
    });

    it('힌트 사용 시 점수 차감', () => {
      const createdAt = new Date(Date.now() - 10_000).toISOString(); // 10초 경과
      const score = calculateScore(createdAt, 2); // 힌트 2회
      // 100 - 10 - 20 = 70
      expect(score).toBeLessThanOrEqual(70);
      expect(score).toBeGreaterThanOrEqual(68);
    });

    it('최소 점수는 0이다', () => {
      const createdAt = new Date(Date.now() - 200_000).toISOString(); // 200초 경과
      const score = calculateScore(createdAt, 3);
      expect(score).toBe(0);
    });

    it('정확한 점수 계산 검증', () => {
      const createdAt = new Date(Date.now() - 20_000).toISOString(); // 20초 경과
      const score = calculateScore(createdAt, 1); // 힌트 1회
      // 100 - 20 - 10 = 70
      expect(score).toBeLessThanOrEqual(70);
      expect(score).toBeGreaterThanOrEqual(68);
    });
  });

  describe('createGame()', () => {
    it('게임 세션을 생성한다', () => {
      const session = scrambleService.createGame();
      expect(session.gameType).toBe('scramble');
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.attempts).toBe(0);
    });

    it('scrambled가 answer와 다르다', () => {
      // 여러 번 시도해서 최소 한 번은 달라야 한다
      let differentCount = 0;
      for (let i = 0; i < 10; i++) {
        const session = scrambleService.createGame();
        const state = session.state as ScrambleState;
        if (state.scrambled !== state.answer) differentCount++;
      }
      expect(differentCount).toBeGreaterThan(0);
    });

    it('wordLength가 4~8 범위이다', () => {
      for (let i = 0; i < 10; i++) {
        const session = scrambleService.createGame();
        const state = session.state as ScrambleState;
        expect(state.answer.length).toBeGreaterThanOrEqual(4);
        expect(state.answer.length).toBeLessThanOrEqual(8);
      }
    });

    it('초기 힌트 배열은 비어있다', () => {
      const session = scrambleService.createGame();
      const state = session.state as ScrambleState;
      expect(state.hints).toEqual([]);
      expect(state.hintCount).toBe(0);
    });

    it('maxHints와 timeLimit이 올바르다', () => {
      const session = scrambleService.createGame();
      const state = session.state as ScrambleState;
      expect(state.maxHints).toBe(3);
      expect(state.timeLimit).toBe(60);
    });
  });

  describe('submitGuess()', () => {
    function makeSession(answer: string, overrideCreatedAt?: string) {
      const session = scrambleService.createGame();
      const state = session.state as ScrambleState;
      state.answer = answer;
      state.scrambled = shuffleWord(answer);
      if (overrideCreatedAt) {
        session.createdAt = overrideCreatedAt;
      }
      return session;
    }

    it('정답 입력 시 isCorrect=true, isGameOver=true', () => {
      const session = makeSession('PLANET');
      const result = scrambleService.submitGuess(session, 'PLANET');
      expect(result.isCorrect).toBe(true);
      expect(result.isGameOver).toBe(true);
      expect(session.isWon).toBe(true);
      expect(session.isActive).toBe(false);
    });

    it('오답 입력 시 isCorrect=false, isGameOver=false', () => {
      const session = makeSession('PLANET');
      const result = scrambleService.submitGuess(session, 'FLOWER');
      expect(result.isCorrect).toBe(false);
      expect(result.isGameOver).toBe(false);
      expect(session.isWon).toBe(false);
      expect(session.isActive).toBe(true);
    });

    it('시도 횟수가 증가한다', () => {
      const session = makeSession('PLANET');
      scrambleService.submitGuess(session, 'WRONG');
      expect(session.attempts).toBe(1);
      scrambleService.submitGuess(session, 'WRONG2');
      expect(session.attempts).toBe(2);
    });

    it('소문자 입력을 대문자로 변환한다', () => {
      const session = makeSession('PLANET');
      const result = scrambleService.submitGuess(session, 'planet');
      expect(result.isCorrect).toBe(true);
    });

    it('시간 초과 시 TIME_OVER 에러', () => {
      const oldTime = new Date(Date.now() - 61_000).toISOString();
      const session = makeSession('PLANET', oldTime);
      expectCode(() => scrambleService.submitGuess(session, 'PLANET'), 'TIME_OVER');
    });

    it('시간 초과 시 isActive=false, isWon=false', () => {
      const oldTime = new Date(Date.now() - 61_000).toISOString();
      const session = makeSession('PLANET', oldTime);
      try {
        scrambleService.submitGuess(session, 'PLANET');
      } catch {
        // expected
      }
      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(false);
    });
  });

  describe('getPublicView()', () => {
    it('answer를 숨긴다 (isActive=true)', () => {
      const session = scrambleService.createGame();
      const view = scrambleService.getPublicView(session, []);
      expect(view).not.toHaveProperty('answer');
      expect(view).toHaveProperty('scrambled');
      expect(view).toHaveProperty('wordLength');
    });

    it('게임 종료 시 answer를 공개한다', () => {
      const session = scrambleService.createGame();
      const state = session.state as ScrambleState;
      session.isActive = false;
      session.isWon = true;
      const view = scrambleService.getPublicView(session, []);
      expect(view['answer']).toBe(state.answer);
    });

    it('필수 필드를 모두 포함한다', () => {
      const session = scrambleService.createGame();
      const view = scrambleService.getPublicView(session, []);
      expect(view).toHaveProperty('id');
      expect(view).toHaveProperty('gameType', 'scramble');
      expect(view).toHaveProperty('isActive');
      expect(view).toHaveProperty('isWon');
      expect(view).toHaveProperty('scrambled');
      expect(view).toHaveProperty('wordLength');
      expect(view).toHaveProperty('hints');
      expect(view).toHaveProperty('hintCount');
      expect(view).toHaveProperty('maxHints');
      expect(view).toHaveProperty('timeLimit');
      expect(view).toHaveProperty('createdAt');
    });

    it('승리 시 score를 포함한다', () => {
      const session = scrambleService.createGame();
      session.isActive = false;
      session.isWon = true;
      const view = scrambleService.getPublicView(session, []);
      expect(view).toHaveProperty('score');
      expect(typeof view['score']).toBe('number');
    });
  });
});
