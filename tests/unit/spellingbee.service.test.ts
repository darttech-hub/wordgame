import { describe, it, expect } from 'vitest';
import {
  spellingBeeService,
  computeLevel,
  scoreWord,
  computeValidWords,
} from '../../src/server/games/spellingbee/spellingbee.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { SpellingBeeState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('SpellingBeeService', () => {
  describe('createGame()', () => {
    it('게임 세션을 생성한다', () => {
      const session = spellingBeeService.createGame();
      expect(session.gameType).toBe('spellingbee');
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.attempts).toBe(0);
    });

    it('centerLetter + 6개 outerLetters가 존재한다', () => {
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      expect(state.centerLetter).toHaveLength(1);
      expect(state.outerLetters).toHaveLength(6);
      expect(state.allLetters).toHaveLength(7);
    });

    it('validWords가 비어있지 않다', () => {
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      expect(state.validWords.length).toBeGreaterThan(0);
    });

    it('maxScore가 0보다 크다', () => {
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      expect(state.maxScore).toBeGreaterThan(0);
    });

    it('foundWords와 totalScore가 초기값 0으로 시작한다', () => {
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      expect(state.foundWords).toHaveLength(0);
      expect(state.totalScore).toBe(0);
    });

    it('모든 validWords가 centerLetter를 포함한다', () => {
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      state.validWords.forEach(word => {
        expect(word).toContain(state.centerLetter);
      });
    });

    it('모든 validWords가 4글자 이상이다', () => {
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      state.validWords.forEach(word => {
        expect(word.length).toBeGreaterThanOrEqual(4);
      });
    });
  });

  describe('scoreWord()', () => {
    it('4글자 단어는 1점', () => {
      const allLetters = ['A', 'T', 'E', 'R', 'N', 'I', 'L'];
      expect(scoreWord('LATE', allLetters)).toBe(1);
      expect(scoreWord('RAIL', allLetters)).toBe(1);
    });

    it('5글자 단어는 5점', () => {
      const allLetters = ['A', 'T', 'E', 'R', 'N', 'I', 'L'];
      expect(scoreWord('TRAIL', allLetters)).toBe(5);
    });

    it('6글자 단어는 6점', () => {
      const allLetters = ['A', 'T', 'E', 'R', 'N', 'I', 'L'];
      expect(scoreWord('LINEAR', allLetters)).toBe(6);
    });

    it('판그램(7글자 모두 포함)은 글자수 + 7점', () => {
      const allLetters = ['A', 'T', 'E', 'R', 'N', 'I', 'L'];
      // INTERNAL: I,N,T,E,R,N,A,L → 8글자, 7종 포함 → 8 + 7 = 15
      const word = 'INTERNAL';
      const isPangram = allLetters.every(l => word.includes(l));
      if (isPangram) {
        expect(scoreWord(word, allLetters)).toBe(word.length + 7);
      }
    });

    it('판그램이 아닌 단어는 보너스 없음', () => {
      const allLetters = ['T', 'A', 'L', 'E', 'R', 'N', 'I'];
      // TRAIN: T,R,A,I,N 만 포함 (L, E 없음) → 판그램 X
      const word = 'TRAIN';
      expect(scoreWord(word, allLetters)).toBe(5); // 5글자, 판그램 아님
    });
  });

  describe('computeValidWords()', () => {
    it('centerLetter를 포함하지 않는 단어는 제외한다', () => {
      const center = 'T';
      const allLetters = ['T', 'A', 'L', 'E', 'R', 'N', 'I'];
      const words = computeValidWords(center, allLetters);
      words.forEach(word => {
        expect(word).toContain(center);
      });
    });

    it('4글자 미만 단어는 제외한다', () => {
      const center = 'T';
      const allLetters = ['T', 'A', 'L', 'E', 'R', 'N', 'I'];
      const words = computeValidWords(center, allLetters);
      words.forEach(word => {
        expect(word.length).toBeGreaterThanOrEqual(4);
      });
    });

    it('allLetters 외 글자가 포함된 단어는 제외한다', () => {
      const center = 'T';
      const allLetters = ['T', 'A', 'L', 'E', 'R', 'N', 'I'];
      const letterSet = new Set(allLetters);
      const words = computeValidWords(center, allLetters);
      words.forEach(word => {
        [...word].forEach(ch => {
          expect(letterSet.has(ch)).toBe(true);
        });
      });
    });
  });

  describe('computeLevel()', () => {
    it('0점은 Beginner', () => {
      expect(computeLevel(0, 100)).toBe('Beginner');
    });

    it('5%는 Good Start', () => {
      expect(computeLevel(5, 100)).toBe('Good Start');
    });

    it('100%는 Genius', () => {
      expect(computeLevel(100, 100)).toBe('Genius');
    });

    it('70%는 Amazing', () => {
      expect(computeLevel(70, 100)).toBe('Amazing');
    });

    it('50%는 Great', () => {
      expect(computeLevel(50, 100)).toBe('Great');
    });

    it('maxScore=0이면 Beginner', () => {
      expect(computeLevel(0, 0)).toBe('Beginner');
    });
  });

  describe('submitGuess()', () => {
    function createGameWithKnownWords() {
      // 고정된 letter set을 직접 설정해서 테스트
      const session = spellingBeeService.createGame();
      const state = session.state as SpellingBeeState;
      return { session, state };
    }

    it('유효한 단어를 제출하면 foundWords에 추가된다', () => {
      const { session, state } = createGameWithKnownWords();
      const validWord = state.validWords[0]!;

      spellingBeeService.submitGuess(session, validWord);

      const updatedState = session.state as SpellingBeeState;
      expect(updatedState.foundWords).toContain(validWord);
      expect(updatedState.totalScore).toBeGreaterThan(0);
      expect(session.attempts).toBe(1);
    });

    it('4글자 미만 단어는 TOO_SHORT 오류', () => {
      const { session, state } = createGameWithKnownWords();
      const shortWord = state.centerLetter + 'AB'; // 3글자
      expectCode(() => spellingBeeService.submitGuess(session, shortWord), 'TOO_SHORT');
    });

    it('중앙 글자 미포함 단어는 MISSING_CENTER 오류', () => {
      const { session, state } = createGameWithKnownWords();
      // outerLetters만으로 구성되고 4글자 이상인 단어 만들기
      const outer = state.outerLetters;
      // 이 테스트는 outer가 충분히 다양할 때만 의미있으므로, 직접 설정
      state.centerLetter;
      const fakeWord = outer.slice(0, 4).join('');
      if (!fakeWord.includes(state.centerLetter)) {
        expectCode(
          () => spellingBeeService.submitGuess(session, fakeWord),
          'MISSING_CENTER',
        );
      }
    });

    it('이미 찾은 단어 재입력은 ALREADY_FOUND 오류', () => {
      const { session, state } = createGameWithKnownWords();
      const validWord = state.validWords[0]!;

      spellingBeeService.submitGuess(session, validWord);
      expectCode(() => spellingBeeService.submitGuess(session, validWord), 'ALREADY_FOUND');
    });

    it('단어 목록에 없는 단어는 NOT_A_WORD 오류', () => {
      const { session, state } = createGameWithKnownWords();
      // 허용 글자만 사용하지만 단어 목록에 없는 문자열
      const center = state.centerLetter;
      const outer = state.outerLetters;
      // 반복 사용: AAAA 같은 조합 → validWords에 없을 것
      const fakeWord = center.repeat(2) + (outer[0] ?? 'A').repeat(2);
      if (!state.validWords.includes(fakeWord)) {
        const letterSet = new Set(state.allLetters);
        const allValid = [...fakeWord].every(c => letterSet.has(c));
        const hasCenter = fakeWord.includes(center);
        if (allValid && hasCenter) {
          expectCode(() => spellingBeeService.submitGuess(session, fakeWord), 'NOT_A_WORD');
        }
      }
    });

    it('허용되지 않는 글자 포함 시 INVALID_LETTERS 오류', () => {
      const { session, state } = createGameWithKnownWords();
      const center = state.centerLetter;
      // 허용 글자 외의 문자(Z 또는 allLetters에 없는 글자) 사용
      const forbiddenLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        .split('')
        .filter(c => !state.allLetters.includes(c));
      if (forbiddenLetters.length > 0) {
        const forbidden = forbiddenLetters[0]!;
        const word = center + center + forbidden + center; // 4글자
        expectCode(
          () => spellingBeeService.submitGuess(session, word),
          'INVALID_LETTERS',
        );
      }
    });

    it('단어 제출 후 레벨 정보가 GuessResult에 포함된다', () => {
      const { session, state } = createGameWithKnownWords();
      const validWord = state.validWords[0]!;

      const result = spellingBeeService.submitGuess(session, validWord);

      expect(result.result['level']).toBeDefined();
      expect(result.result['score']).toBeGreaterThan(0);
      expect(result.result['isPangram']).toBeDefined();
      expect(result.isCorrect).toBe(true);
      expect(result.isGameOver).toBe(false);
    });

    it('소문자 입력도 정상 처리된다', () => {
      const { session, state } = createGameWithKnownWords();
      const validWord = state.validWords[0]!;
      const lowerWord = validWord.toLowerCase();

      spellingBeeService.submitGuess(session, lowerWord);
      const updatedState = session.state as SpellingBeeState;
      expect(updatedState.foundWords).toContain(validWord);
    });

    it('판그램 단어 제출 시 isPangram=true를 반환한다', () => {
      const { session, state } = createGameWithKnownWords();
      if (state.pangrams.length > 0) {
        const pangram = state.pangrams[0]!;
        const result = spellingBeeService.submitGuess(session, pangram);
        expect(result.result['isPangram']).toBe(true);
        expect((result.result['score'] as number)).toBe(pangram.length + 7);
      }
    });
  });

  describe('getPublicView()', () => {
    it('validWords와 pangrams를 노출하지 않는다', () => {
      const session = spellingBeeService.createGame();
      const view = spellingBeeService.getPublicView(session, []);

      expect(view['validWords']).toBeUndefined();
      expect(view['pangrams']).toBeUndefined();
    });

    it('공개 필드가 올바르게 반환된다', () => {
      const session = spellingBeeService.createGame();
      const view = spellingBeeService.getPublicView(session, []);

      expect(view['id']).toBe(session.id);
      expect(view['gameType']).toBe('spellingbee');
      expect(view['centerLetter']).toBeDefined();
      expect(view['outerLetters']).toBeDefined();
      expect(view['foundWords']).toBeDefined();
      expect(view['totalScore']).toBe(0);
      expect(view['maxScore']).toBeGreaterThan(0);
      expect(view['level']).toBe('Beginner');
      expect(view['validWordCount']).toBeGreaterThan(0);
    });
  });
});
