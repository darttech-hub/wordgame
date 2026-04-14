import { describe, it, expect } from 'vitest';
import { boggleService } from '../../src/server/games/boggle/boggle.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { BoggleState } from '../../src/shared/types.js';
import { BOGGLE } from '../../src/shared/constants.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('boggleService', () => {
  describe('createGame()', () => {
    it('isActive=true, isWon=false, gameType=boggle', () => {
      const session = boggleService.createGame();
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.gameType).toBe('boggle');
    });

    it('4x4 격자 생성', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      expect(state.grid).toHaveLength(BOGGLE.GRID_SIZE);
      state.grid.forEach(row => {
        expect(row).toHaveLength(BOGGLE.GRID_SIZE);
      });
    });

    it('foundWords=[], totalScore=0', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      expect(state.foundWords).toHaveLength(0);
      expect(state.totalScore).toBe(0);
    });

    it('validWords 배열이 존재하고 비어있지 않음', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      expect(Array.isArray(state.validWords)).toBe(true);
      expect(state.validWords.length).toBeGreaterThan(0);
    });

    it('timeLimit=180', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      expect(state.timeLimit).toBe(BOGGLE.TIME_LIMIT);
    });
  });

  describe('submitGuess()', () => {
    it('유효한 단어 제출 → score 반환, foundWords에 추가', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      const word = state.validWords[0]!;
      const result = boggleService.submitGuess(session, word);
      expect(result.isCorrect).toBe(true);
      expect(result.result['word']).toBe(word);
      expect(typeof result.result['score']).toBe('number');
      expect((result.result['score'] as number)).toBeGreaterThan(0);
      expect(state.foundWords).toContain(word);
    });

    it('격자에서 만들 수 없는 단어 → INVALID_WORD', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      const validSet = new Set(state.validWords);
      // Find a word from boggle word set that is NOT in validWords
      // ZZZZZ is definitely not valid
      expectCode(() => boggleService.submitGuess(session, 'ZZZZZ'), 'INVALID_WORD');
    });

    it('이미 찾은 단어 재제출 → ALREADY_FOUND', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      const word = state.validWords[0]!;
      boggleService.submitGuess(session, word);
      expectCode(() => boggleService.submitGuess(session, word), 'ALREADY_FOUND');
    });

    it('2글자 단어 → TOO_SHORT', () => {
      const session = boggleService.createGame();
      expectCode(() => boggleService.submitGuess(session, 'AB'), 'TOO_SHORT');
    });

    it('totalScore 누적됨', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      if (state.validWords.length < 2) return;
      boggleService.submitGuess(session, state.validWords[0]!);
      boggleService.submitGuess(session, state.validWords[1]!);
      expect(state.totalScore).toBeGreaterThan(0);
    });
  });

  describe('getPublicView()', () => {
    it('grid, foundWords, totalScore, timeLeft 포함', () => {
      const session = boggleService.createGame();
      const view = boggleService.getPublicView(session, []);
      expect(view['grid']).toBeDefined();
      expect(Array.isArray(view['foundWords'])).toBe(true);
      expect(view['totalScore']).toBe(0);
      expect(typeof view['timeLeft']).toBe('number');
      expect((view['timeLeft'] as number)).toBeGreaterThan(0);
      expect(view['totalValidWords']).toBeGreaterThan(0);
    });

    it('단어 발견 후 foundWords 증가', () => {
      const session = boggleService.createGame();
      const state = session.state as BoggleState;
      const word = state.validWords[0]!;
      boggleService.submitGuess(session, word);
      const view = boggleService.getPublicView(session, []);
      expect((view['foundWords'] as string[]).length).toBe(1);
    });
  });
});
