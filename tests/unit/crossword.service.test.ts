import { describe, it, expect } from 'vitest';
import { crosswordService, computeSolvedClues, checkComplete } from '../../src/server/games/crossword/crossword.service.js';
import { PUZZLES } from '../../src/server/games/crossword/puzzles.js';
import { AppError } from '../../src/shared/errors.js';
import type { CrosswordState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('CrosswordService', () => {
  describe('createGame()', () => {
    it('5×5 격자를 생성한다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      expect(session.gameType).toBe('crossword');
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(state.grid).toHaveLength(5);
      state.grid.forEach(row => expect(row).toHaveLength(5));
    });

    it('filledGrid는 모두 null로 초기화된다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      state.filledGrid.forEach(row => row.forEach(cell => expect(cell).toBeNull()));
    });

    it('clues가 비어있지 않다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      expect(state.clues.length).toBeGreaterThan(0);
      state.clues.forEach(clue => {
        expect(clue.direction).toMatch(/^(across|down)$/);
        expect(clue.length).toBeGreaterThanOrEqual(3);
        expect(clue.answer.length).toBe(clue.length);
      });
    });

    it('difficulty 옵션으로 퍼즐을 필터링한다', () => {
      for (let i = 0; i < 5; i++) {
        const session = crosswordService.createGame({ difficulty: 'easy' });
        const state = session.state as CrosswordState;
        expect(state.difficulty).toBe('easy');
      }
    });

    it('초기 hintCount=0, maxHints=3, checkCount=0', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      expect(state.hintCount).toBe(0);
      expect(state.maxHints).toBe(3);
      expect(state.checkCount).toBe(0);
      expect(state.solvedClues).toHaveLength(0);
    });
  });

  describe('submitGuess()', () => {
    it('유효한 셀에 글자를 입력하면 filledGrid가 업데이트된다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      // 블락되지 않은 첫 번째 셀 찾기
      let targetRow = 0, targetCol = 0;
      outer: for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (!state.grid[r]![c]!.isBlocked) {
            targetRow = r; targetCol = c; break outer;
          }
        }
      }

      crosswordService.submitGuess(session, `${targetRow},${targetCol},X`);
      expect((session.state as CrosswordState).filledGrid[targetRow]![targetCol]).toBe('X');
      expect(session.attempts).toBe(1);
    });

    it('블랙 칸에 입력하면 INVALID_CELL 오류', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      // 블랙 칸 찾기
      let blockedRow = -1, blockedCol = -1;
      outer: for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (state.grid[r]![c]!.isBlocked) {
            blockedRow = r; blockedCol = c; break outer;
          }
        }
      }

      if (blockedRow >= 0) {
        expectCode(
          () => crosswordService.submitGuess(session, `${blockedRow},${blockedCol},A`),
          'INVALID_CELL',
        );
      }
    });

    it('잘못된 입력 형식은 INVALID_INPUT 오류', () => {
      const session = crosswordService.createGame();
      expectCode(() => crosswordService.submitGuess(session, 'invalid'), 'INVALID_INPUT');
      expectCode(() => crosswordService.submitGuess(session, '0,0,AB'), 'INVALID_INPUT');
      expectCode(() => crosswordService.submitGuess(session, '9,0,A'), 'INVALID_INPUT');
    });

    it('모든 칸 정답 입력 시 isWon=true', () => {
      const session = crosswordService.createGame({ difficulty: 'easy' });
      const state = session.state as CrosswordState;

      // 정답으로 모든 빈 칸 채우기
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (!state.grid[r]![c]!.isBlocked) {
            crosswordService.submitGuess(session, `${r},${c},${state.grid[r]![c]!.answer}`);
          }
        }
      }

      expect(session.isWon).toBe(true);
      expect(session.isActive).toBe(false);
    });
  });

  describe('computeSolvedClues()', () => {
    it('클루의 모든 칸이 정답으로 채워지면 해당 클루 번호가 포함된다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      const clue = state.clues[0]!;
      // 해당 클루의 모든 칸을 정답으로 채우기
      for (let i = 0; i < clue.length; i++) {
        const r = clue.direction === 'across' ? clue.startRow : clue.startRow + i;
        const c = clue.direction === 'across' ? clue.startCol + i : clue.startCol;
        state.filledGrid[r]![c] = clue.answer[i]!;
      }

      const solved = computeSolvedClues(state);
      expect(solved).toContain(clue.number);
    });

    it('빈 격자는 solvedClues가 비어있다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      expect(computeSolvedClues(state)).toHaveLength(0);
    });
  });

  describe('checkComplete()', () => {
    it('정답으로 가득 찬 격자는 true를 반환한다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;

      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (!state.grid[r]![c]!.isBlocked) {
            state.filledGrid[r]![c] = state.grid[r]![c]!.answer;
          }
        }
      }

      expect(checkComplete(state)).toBe(true);
    });

    it('빈 칸이 있으면 false를 반환한다', () => {
      const session = crosswordService.createGame();
      const state = session.state as CrosswordState;
      expect(checkComplete(state)).toBe(false);
    });
  });

  describe('getPublicView()', () => {
    it('정답(grid answer)을 클라이언트에 노출하지 않는다', () => {
      const session = crosswordService.createGame();
      const view = crosswordService.getPublicView(session, []);
      const json = JSON.stringify(view);

      // gridMeta에는 answer 필드가 없어야 함
      const state = session.state as CrosswordState;
      const answer = state.grid[0]![0]!.answer;
      if (answer) {
        // gridMeta에 answer 필드가 직접 노출되지 않음을 확인
        expect(view['gridMeta']).toBeDefined();
        const meta = (view['gridMeta'] as Array<Array<Record<string, unknown>>>)[0]![0]!;
        expect(meta['answer']).toBeUndefined();
      }
    });

    it('clues에서 answer 필드가 제거된다', () => {
      const session = crosswordService.createGame();
      const view = crosswordService.getPublicView(session, []);
      const clues = view['clues'] as Array<Record<string, unknown>>;

      clues.forEach(clue => {
        expect(clue['answer']).toBeUndefined();
      });
    });
  });

  describe('퍼즐 유효성', () => {
    it('모든 퍼즐이 5×5 격자를 가진다', () => {
      PUZZLES.forEach(puzzle => {
        expect(puzzle.grid).toHaveLength(5);
        puzzle.grid.forEach(row => expect(row).toHaveLength(5));
      });
    });

    it('모든 퍼즐에 across와 down 클루가 있다', () => {
      PUZZLES.forEach(puzzle => {
        expect(puzzle.clues.across.length).toBeGreaterThan(0);
        expect(puzzle.clues.down.length).toBeGreaterThan(0);
      });
    });

    it('모든 클루의 단어 길이가 3 이상이다', () => {
      PUZZLES.forEach(puzzle => {
        const session = crosswordService.createGame({ difficulty: puzzle.difficulty });
        // puzzleId로 식별하기 어려우므로 서비스 레벨에서 직접 검증
        const allClues = [
          ...puzzle.clues.across.map(c => ({ ...c, direction: 'across' as const })),
          ...puzzle.clues.down.map(c => ({ ...c, direction: 'down' as const })),
        ];
        allClues.forEach(clue => {
          const size = 5;
          let len = 0;
          if (clue.direction === 'across') {
            let c = clue.col;
            while (c < size && puzzle.grid[clue.row]![c] !== '#') { len++; c++; }
          } else {
            let r = clue.row;
            while (r < size && puzzle.grid[r]![clue.col] !== '#') { len++; r++; }
          }
          expect(len).toBeGreaterThanOrEqual(3);
        });
      });
    });
  });
});
