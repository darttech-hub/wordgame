import { describe, it, expect } from 'vitest';
import { cryptogramService } from '../../src/server/games/cryptogram/cryptogram.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { CryptogramState } from '../../src/shared/types.js';
import { CRYPTOGRAM } from '../../src/shared/constants.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('cryptogramService', () => {
  describe('createGame()', () => {
    it('isActive=true, isWon=false, gameType=cryptogram', () => {
      const session = cryptogramService.createGame();
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.gameType).toBe('cryptogram');
    });

    it('playerMapping={}, revealedLetters=[]', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      expect(state.playerMapping).toEqual({});
      expect(state.revealedLetters).toHaveLength(0);
    });

    it('hintCount=3', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      expect(state.hintCount).toBe(CRYPTOGRAM.MAX_HINTS);
    });

    it('uniqueCipherLetters가 비어있지 않음', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      expect(state.uniqueCipherLetters.length).toBeGreaterThan(0);
    });

    it('cipherText가 존재하고 plainText와 다름', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      expect(state.cipherText.length).toBeGreaterThan(0);
      // Cipher text should differ from plain text (substitution)
      expect(state.cipherText).not.toBe(state.plainText);
    });
  });

  describe('submitGuess()', () => {
    it('올바른 매핑 제출 → isCorrect=true, filledCount 증가', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      const cipherLetter = state.uniqueCipherLetters[0]!;
      const correctPlain = state.cipherToPlain[cipherLetter]!;
      const result = cryptogramService.submitGuess(session, `${cipherLetter}=${correctPlain}`);
      expect(result.isCorrect).toBe(true);
      expect(result.result['cipherLetter']).toBe(cipherLetter);
      expect(result.result['plainLetter']).toBe(correctPlain);
      expect(result.result['isCorrect']).toBe(true);
      expect(result.result['filledCount']).toBe(1);
    });

    it('잘못된 매핑 제출 → isCorrect=true (저장됨), result.isCorrect=false', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      const cipherLetter = state.uniqueCipherLetters[0]!;
      const correctPlain = state.cipherToPlain[cipherLetter]!;
      // Use a different letter as plain
      const wrongPlain = correctPlain === 'A' ? 'B' : 'A';
      const result = cryptogramService.submitGuess(session, `${cipherLetter}=${wrongPlain}`);
      expect(result.isCorrect).toBe(true); // guess is accepted
      expect(result.result['isCorrect']).toBe(false); // but mapping is wrong
    });

    it('잘못된 형식 → INVALID_INPUT', () => {
      const session = cryptogramService.createGame();
      expectCode(() => cryptogramService.submitGuess(session, 'AB'), 'INVALID_INPUT');
    });

    it('암호문에 없는 글자 → INVALID_MAPPING', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      // Find a letter not in uniqueCipherLetters
      const notInCipher = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(
        c => !state.uniqueCipherLetters.includes(c)
      );
      if (!notInCipher) return;
      expectCode(() => cryptogramService.submitGuess(session, `${notInCipher}=A`), 'INVALID_MAPPING');
    });

    it('모든 글자 올바르게 맵핑 → isWon=true, isActive=false', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      for (const cl of state.uniqueCipherLetters) {
        cryptogramService.submitGuess(session, `${cl}=${state.cipherToPlain[cl]}`);
        if (session.isWon) break;
      }
      expect(session.isWon).toBe(true);
      expect(session.isActive).toBe(false);
    });
  });

  describe('getPublicView()', () => {
    it('cipherText, playerMapping, uniqueCipherLetters, filledCount, totalCount 포함', () => {
      const session = cryptogramService.createGame();
      const view = cryptogramService.getPublicView(session, []);
      expect(typeof view['cipherText']).toBe('string');
      expect(view['playerMapping']).toBeDefined();
      expect(Array.isArray(view['uniqueCipherLetters'])).toBe(true);
      expect(view['filledCount']).toBe(0);
      expect(typeof view['totalCount']).toBe('number');
    });

    it('게임 진행 중에는 solution 미공개', () => {
      const session = cryptogramService.createGame();
      const view = cryptogramService.getPublicView(session, []);
      expect(view['solution']).toBeUndefined();
    });

    it('게임 종료 후 solution 공개', () => {
      const session = cryptogramService.createGame();
      const state = session.state as CryptogramState;
      for (const cl of state.uniqueCipherLetters) {
        cryptogramService.submitGuess(session, `${cl}=${state.cipherToPlain[cl]}`);
        if (session.isWon) break;
      }
      const view = cryptogramService.getPublicView(session, []);
      expect(view['solution']).toBeDefined();
    });
  });
});
