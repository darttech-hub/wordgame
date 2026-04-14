import { describe, it, expect } from 'vitest';
import { wordSearchService } from '../../src/server/games/wordsearch/wordsearch.service.js';
import { DIRECTION_DELTAS } from '../../src/server/games/wordsearch/grid.js';
import { AppError } from '../../src/shared/errors.js';
import type { WordSearchState } from '../../src/shared/types.js';
import { WORDSEARCH } from '../../src/shared/constants.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

function getValidInput(placement: { startRow: number; startCol: number; word: string; direction: string }): string {
  const [dr, dc] = DIRECTION_DELTAS[placement.direction]!;
  const endR = placement.startRow + dr * (placement.word.length - 1);
  const endC = placement.startCol + dc * (placement.word.length - 1);
  return `${placement.startRow},${placement.startCol},${endR},${endC}`;
}

describe('wordSearchService', () => {
  describe('createGame()', () => {
    it('isActive=true, isWon=false, gameType=wordsearch', () => {
      const session = wordSearchService.createGame();
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.gameType).toBe('wordsearch');
    });

    it('15x15 격자 생성', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      expect(state.grid).toHaveLength(WORDSEARCH.GRID_SIZE);
      state.grid.forEach(row => {
        expect(row).toHaveLength(WORDSEARCH.GRID_SIZE);
      });
    });

    it('hiddenWords가 존재하고 비어있지 않음', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      expect(state.hiddenWords.length).toBeGreaterThan(0);
    });

    it('foundWords=[], hintCount=3', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      expect(state.foundWords).toHaveLength(0);
      expect(state.hintCount).toBe(WORDSEARCH.MAX_HINTS);
    });
  });

  describe('submitGuess()', () => {
    it('유효한 범위 → word 반환, foundWords에 추가', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      const placement = state.placements[0]!;
      const input = getValidInput(placement);
      const result = wordSearchService.submitGuess(session, input);
      expect(result.isCorrect).toBe(true);
      expect(result.result['word']).toBe(placement.word);
      expect(state.foundWords).toContain(placement.word);
    });

    it('잘못된 형식 → INVALID_SELECTION', () => {
      const session = wordSearchService.createGame();
      expectCode(() => wordSearchService.submitGuess(session, '1,2,3'), 'INVALID_SELECTION');
    });

    it('범위 초과 → INVALID_SELECTION', () => {
      const session = wordSearchService.createGame();
      expectCode(() => wordSearchService.submitGuess(session, '0,0,20,20'), 'INVALID_SELECTION');
    });

    it('해당 범위에 단어 없음 → INVALID_SELECTION', () => {
      const session = wordSearchService.createGame();
      // Submit a valid-sized selection that doesn't match any placement
      expectCode(() => wordSearchService.submitGuess(session, '0,0,0,1'), 'INVALID_SELECTION');
    });

    it('이미 찾은 단어 재제출 → ALREADY_FOUND', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      const placement = state.placements[0]!;
      const input = getValidInput(placement);
      wordSearchService.submitGuess(session, input);
      expectCode(() => wordSearchService.submitGuess(session, input), 'ALREADY_FOUND');
    });

    it('모든 단어 찾기 → isWon=true, isActive=false', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      for (const placement of state.placements) {
        if (!state.foundWords.includes(placement.word)) {
          wordSearchService.submitGuess(session, getValidInput(placement));
        }
      }
      expect(session.isWon).toBe(true);
      expect(session.isActive).toBe(false);
    });
  });

  describe('getPublicView()', () => {
    it('grid, hiddenWords, foundWords, hintCount, theme 포함', () => {
      const session = wordSearchService.createGame();
      const view = wordSearchService.getPublicView(session, []);
      expect(view['grid']).toBeDefined();
      expect(Array.isArray(view['hiddenWords'])).toBe(true);
      expect(Array.isArray(view['foundWords'])).toBe(true);
      expect(view['hintCount']).toBe(WORDSEARCH.MAX_HINTS);
      expect(typeof view['theme']).toBe('string');
    });

    it('게임 진행 중에는 placements 미공개', () => {
      const session = wordSearchService.createGame();
      const view = wordSearchService.getPublicView(session, []);
      expect(view['placements']).toBeUndefined();
    });

    it('게임 종료 후 placements 공개', () => {
      const session = wordSearchService.createGame();
      const state = session.state as WordSearchState;
      for (const placement of state.placements) {
        if (!state.foundWords.includes(placement.word)) {
          wordSearchService.submitGuess(session, getValidInput(placement));
        }
      }
      const view = wordSearchService.getPublicView(session, []);
      expect(view['placements']).toBeDefined();
    });
  });
});
