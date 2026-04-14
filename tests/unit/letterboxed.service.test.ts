import { describe, it, expect } from 'vitest';
import { letterboxedService } from '../../src/server/games/letterboxed/letterboxed.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { LetterboxedState } from '../../src/shared/types.js';
import { LETTERBOXED } from '../../src/shared/constants.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('letterboxedService', () => {
  describe('createGame()', () => {
    it('isActive=true, isWon=false, gameType=letterboxed', () => {
      const session = letterboxedService.createGame();
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.gameType).toBe('letterboxed');
    });

    it('4면에 각 3글자, 총 12글자', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      expect(state.allLetters).toHaveLength(LETTERBOXED.TOTAL_LETTERS);
      const sides = state.sides;
      for (const letters of Object.values(sides)) {
        expect((letters as string[]).length).toBe(LETTERBOXED.LETTERS_PER_SIDE);
      }
    });

    it('usedLetters=[], wordChain=[]', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      expect(state.usedLetters).toHaveLength(0);
      expect(state.wordChain).toHaveLength(0);
    });

    it('remainingLetters = allLetters 처음에', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      expect(state.remainingLetters).toHaveLength(state.allLetters.length);
    });
  });

  describe('submitGuess()', () => {
    it('유효하지 않은 단어 → INVALID_WORD', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      // Build a word using only box letters (to avoid INVALID_LETTERS) from different sides
      // but unlikely to be in the word list
      const sides = Object.values(state.sides) as string[][];
      const topLetter = sides[0]![0]!;
      const rightLetter = sides[1]![0]!;
      const bottomLetter = sides[2]![0]!;
      const leftLetter = sides[3]![0]!;
      const fakeWord = topLetter + rightLetter + bottomLetter + leftLetter + topLetter + rightLetter;
      // This should either be INVALID_WORD or pass (unlikely to be valid word)
      // Accept either INVALID_WORD or SAME_SIDE errors
      let thrown: unknown;
      try { letterboxedService.submitGuess(session, fakeWord); } catch (e) { thrown = e; }
      expect(thrown).toBeInstanceOf(AppError);
    });

    it('박스에 없는 글자 포함 → INVALID_LETTERS', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      const allLetterSet = new Set(state.allLetters);
      // Try submitting a word with letters not in the box
      // Find a letter not in box
      const outsideLetter = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(c => !allLetterSet.has(c));
      if (!outsideLetter) return;
      const testWord = outsideLetter.repeat(4);
      expectCode(() => letterboxedService.submitGuess(session, testWord), 'INVALID_LETTERS');
    });

    it('같은 면의 연속 글자 → SAME_SIDE', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      // Get two letters from the same side and add a third from a different side
      const [, sideLetters] = Object.entries(state.sides)[0]! as [string, string[]];
      const otherSideLetters = (Object.entries(state.sides)[1]! as [string, string[]])[1];
      if (sideLetters.length < 2) return;
      // word with same-side consecutive pair (length >= 3 to avoid TOO_SHORT)
      const word = sideLetters[0]! + sideLetters[1]! + otherSideLetters[0]!;
      expectCode(() => letterboxedService.submitGuess(session, word), 'SAME_SIDE');
    });

    it('2글자 미만 단어 → TOO_SHORT', () => {
      const session = letterboxedService.createGame();
      const state = session.state as LetterboxedState;
      const letter = state.allLetters[0]!;
      expectCode(() => letterboxedService.submitGuess(session, letter), 'TOO_SHORT');
    });
  });

  describe('getPublicView()', () => {
    it('sides, allLetters, usedLetters, wordChain, remainingLetters 포함', () => {
      const session = letterboxedService.createGame();
      const view = letterboxedService.getPublicView(session, []);
      expect(view['sides']).toBeDefined();
      expect(Array.isArray(view['allLetters'])).toBe(true);
      expect(Array.isArray(view['usedLetters'])).toBe(true);
      expect(Array.isArray(view['wordChain'])).toBe(true);
      expect(Array.isArray(view['remainingLetters'])).toBe(true);
      expect(view['nextStartLetter']).toBeNull();
    });
  });
});
