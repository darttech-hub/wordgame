import { describe, it, expect } from 'vitest';
import { wordLadderService } from '../../src/server/games/wordladder/wordladder.service.js';
import { isOneStep } from '../../src/server/games/wordladder/bfs.js';
import { LADDER_WORD_SET } from '../../src/server/games/wordladder/words.js';
import { AppError } from '../../src/shared/errors.js';
import type { WordLadderState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

/** Find a word in LADDER_WORD_SET that differs from `base` by exactly 1 letter, excluding `exclude` */
function findOneStep(base: string, exclude: string[] = []): string | undefined {
  return [...LADDER_WORD_SET].find(
    w => !exclude.includes(w) && isOneStep(base, w)
  );
}

describe('wordLadderService', () => {
  describe('createGame()', () => {
    it('isActive=true, isWon=false, gameType=wordladder', () => {
      const session = wordLadderService.createGame();
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.gameType).toBe('wordladder');
    });

    it('startWord와 currentWord가 동일', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      expect(state.currentWord).toBe(state.startWord);
    });

    it('steps는 startWord 1개로 시작', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      expect(state.steps).toHaveLength(1);
      expect(state.steps[0]).toBe(state.startWord);
    });

    it('optimalSteps가 양수', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      expect(state.optimalSteps).toBeGreaterThan(0);
    });

    it('startWord와 targetWord의 길이가 같음', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      expect(state.startWord.length).toBe(state.targetWord.length);
    });
  });

  describe('submitGuess()', () => {
    it('1글자 다른 유효한 단어 → steps 증가, currentWord 변경', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      const next = findOneStep(state.startWord, [state.targetWord]);
      if (!next) return; // safety
      wordLadderService.submitGuess(session, next);
      expect(state.steps).toHaveLength(2);
      expect(state.currentWord).toBe(next);
    });

    it('유효하지 않은 단어 → INVALID_WORD', () => {
      const session = wordLadderService.createGame();
      expectCode(() => wordLadderService.submitGuess(session, 'XZQWJ'), 'INVALID_WORD');
    });

    it('2글자 이상 다른 단어 → NOT_ONE_STEP', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      const start = state.startWord;
      const twoStep = [...LADDER_WORD_SET].find(
        w => w !== start && !isOneStep(start, w)
      );
      if (!twoStep) return;
      expectCode(() => wordLadderService.submitGuess(session, twoStep), 'NOT_ONE_STEP');
    });

    it('targetWord에 도달 → isWon=true, isActive=false', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      // Force a 1-step game by setting currentWord to be 1 step from target
      const target = state.targetWord;
      if (!LADDER_WORD_SET.has(target)) return; // skip if target not in word set
      const pre = findOneStep(target, [state.startWord]);
      if (!pre) return;
      state.currentWord = pre;
      state.steps[state.steps.length - 1] = pre;

      const result = wordLadderService.submitGuess(session, target);
      expect(result.isGameOver).toBe(true);
      expect(session.isWon).toBe(true);
      expect(session.isActive).toBe(false);
    });

    it('단계 진행 시 stepsCount, distanceToTarget 반환', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      const next = findOneStep(state.startWord, [state.targetWord]);
      if (!next) return;
      const result = wordLadderService.submitGuess(session, next);
      expect(result.result['stepsCount']).toBe(1);
      expect(typeof result.result['distanceToTarget']).toBe('number');
    });
  });

  describe('getPublicView()', () => {
    it('startWord, targetWord, currentWord, steps, stepsCount, optimalSteps 포함', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      const view = wordLadderService.getPublicView(session, []);
      expect(view['startWord']).toBe(state.startWord);
      expect(view['targetWord']).toBe(state.targetWord);
      expect(view['currentWord']).toBe(state.currentWord);
      expect(Array.isArray(view['steps'])).toBe(true);
      expect(view['stepsCount']).toBe(0);
      expect(view['optimalSteps']).toBe(state.optimalSteps);
    });

    it('단계 진행 후 stepsCount 증가', () => {
      const session = wordLadderService.createGame();
      const state = session.state as WordLadderState;
      const next = findOneStep(state.startWord, [state.targetWord]);
      if (!next) return;
      wordLadderService.submitGuess(session, next);
      const view = wordLadderService.getPublicView(session, []);
      expect(view['stepsCount']).toBe(1);
    });
  });
});
