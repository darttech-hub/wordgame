import { describe, it, expect } from 'vitest';
import { hangmanService } from '../../src/server/games/hangman/hangman.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { HangmanState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

function makeSession(word: string) {
  const session = hangmanService.createGame();
  const revealed = new Set([word[0], word[word.length - 1]]);
  const state = session.state as HangmanState;
  state.word = word;
  state.displayWord = word.split('').map((ch, i) =>
    i === 0 || i === word.length - 1 ? ch : '_'
  );
  state.guessedLetters = [...revealed];
  state.wrongGuesses = [];
  return session;
}

describe('HangmanService', () => {
  describe('createGame', () => {
    it('첫 글자와 마지막 글자가 공개된 상태로 시작한다', () => {
      const session = hangmanService.createGame();
      const state = session.state as HangmanState;

      expect(session.gameType).toBe('hangman');
      expect(session.isActive).toBe(true);
      expect(state.maxWrong).toBe(6);
      expect(state.wrongGuesses).toHaveLength(0);

      expect(state.displayWord[0]).toBe(state.word[0]);
      expect(state.displayWord[state.displayWord.length - 1]).toBe(state.word[state.word.length - 1]);

      if (state.word.length > 2) {
        expect(state.displayWord.slice(1, -1).some(ch => ch === '_')).toBe(true);
      }
    });

    it('카테고리를 지정하면 해당 카테고리 단어를 사용한다', () => {
      for (let i = 0; i < 5; i++) {
        const session = hangmanService.createGame({ category: 'fruit' });
        expect((session.state as HangmanState).category).toBe('fruit');
      }
    });

    it('유효하지 않은 카테고리는 무작위 카테고리를 사용한다', () => {
      const session = hangmanService.createGame({ category: 'invalid' });
      expect(['fruit', 'animal', 'country', 'sport', 'color']).toContain(
        (session.state as HangmanState).category
      );
    });
  });

  describe('submitGuess', () => {
    it('정답에 포함된 글자 → displayWord 업데이트', () => {
      const session = makeSession('APPLE');
      const result = hangmanService.submitGuess(session, 'P');
      const state = session.state as HangmanState;

      expect(result.isCorrect).toBe(true);
      expect(state.displayWord).toEqual(['A', 'P', 'P', '_', 'E']);
    });

    it('정답에 없는 글자 → wrongGuesses에 추가', () => {
      const session = makeSession('APPLE');
      hangmanService.submitGuess(session, 'Z');
      expect((session.state as HangmanState).wrongGuesses).toContain('Z');
    });

    it('모든 글자 공개 시 승리', () => {
      const session = makeSession('APPLE'); // A, _, _, _, E 공개
      hangmanService.submitGuess(session, 'P');
      hangmanService.submitGuess(session, 'L');

      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(true);
    });

    it('오답 6회 시 패배', () => {
      const session = makeSession('APPLE');
      ['Z', 'X', 'Q', 'W', 'R', 'T'].forEach(l => {
        if (session.isActive) hangmanService.submitGuess(session, l);
      });

      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(false);
    });

    it('이미 추측한 글자에 ALREADY_GUESSED 오류', () => {
      const session = makeSession('APPLE');
      hangmanService.submitGuess(session, 'P');
      expectCode(() => hangmanService.submitGuess(session, 'P'), 'ALREADY_GUESSED');
    });

    it('단일 알파벳이 아닌 입력에 INVALID_INPUT 오류', () => {
      const session = makeSession('APPLE');
      expectCode(() => hangmanService.submitGuess(session, 'AB'), 'INVALID_INPUT');
      expectCode(() => hangmanService.submitGuess(session, '1'), 'INVALID_INPUT');
      expectCode(() => hangmanService.submitGuess(session, ''), 'INVALID_INPUT');
    });
  });
});
