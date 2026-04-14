import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, CrosswordState, CrosswordCell, CrosswordClue } from '../../../shared/types.js';
import { CROSSWORD } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { PUZZLES } from './puzzles.js';
import type { CrosswordPuzzle } from './puzzles.js';

// ─── 퍼즐 선택 ───────────────────────────────────────────────────────────────

function pickPuzzle(difficulty?: string): CrosswordPuzzle {
  const filtered = difficulty
    ? PUZZLES.filter(p => p.difficulty === difficulty)
    : PUZZLES;
  const pool = filtered.length > 0 ? filtered : PUZZLES;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

// ─── 격자 구성 ───────────────────────────────────────────────────────────────

function buildGrid(puzzle: CrosswordPuzzle): CrosswordCell[][] {
  // 각 셀의 number를 계산 (across/down 시작점)
  const numberMap = new Map<string, number>();
  for (const clue of [...puzzle.clues.across, ...puzzle.clues.down]) {
    numberMap.set(`${clue.row},${clue.col}`, clue.number);
  }

  return puzzle.grid.map((rowArr, r) =>
    rowArr.map((letter, c) => ({
      row: r,
      col: c,
      answer: letter === '#' ? '' : letter,
      isBlocked: letter === '#',
      number: numberMap.get(`${r},${c}`),
    }))
  );
}

// ─── 클루 빌드 ───────────────────────────────────────────────────────────────

function buildClues(puzzle: CrosswordPuzzle, grid: CrosswordCell[][]): CrosswordClue[] {
  const size = CROSSWORD.GRID_SIZE;
  const clues: CrosswordClue[] = [];

  for (const ac of puzzle.clues.across) {
    // across: col 방향으로 끝까지 이동해 단어 추출
    let word = '';
    let c = ac.col;
    while (c < size && !grid[ac.row]![c]!.isBlocked) {
      word += grid[ac.row]![c]!.answer;
      c++;
    }
    clues.push({
      number: ac.number,
      direction: 'across',
      clue: ac.clue,
      startRow: ac.row,
      startCol: ac.col,
      length: word.length,
      answer: word,
    });
  }

  for (const dn of puzzle.clues.down) {
    let word = '';
    let r = dn.row;
    while (r < size && !grid[r]![dn.col]!.isBlocked) {
      word += grid[r]![dn.col]!.answer;
      r++;
    }
    clues.push({
      number: dn.number,
      direction: 'down',
      clue: dn.clue,
      startRow: dn.row,
      startCol: dn.col,
      length: word.length,
      answer: word,
    });
  }

  return clues;
}

// ─── 완성된 클루 계산 ─────────────────────────────────────────────────────────

export function computeSolvedClues(state: CrosswordState): number[] {
  const solved: number[] = [];
  for (const clue of state.clues) {
    let complete = true;
    for (let i = 0; i < clue.length; i++) {
      const r = clue.direction === 'across' ? clue.startRow : clue.startRow + i;
      const c = clue.direction === 'across' ? clue.startCol + i : clue.startCol;
      if (state.filledGrid[r]![c] !== clue.answer[i]) {
        complete = false;
        break;
      }
    }
    if (complete) solved.push(clue.number);
  }
  return solved;
}

// ─── 게임 완성 확인 ──────────────────────────────────────────────────────────

export function checkComplete(state: CrosswordState): boolean {
  const size = CROSSWORD.GRID_SIZE;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = state.grid[r]![c]!;
      if (!cell.isBlocked) {
        if (state.filledGrid[r]![c] !== cell.answer) return false;
      }
    }
  }
  return true;
}

// ─── 힌트: 첫 빈 칸 찾아 정답 채우기 ─────────────────────────────────────────

function revealFirstEmpty(
  state: CrosswordState,
  clue: CrosswordClue,
): { row: number; col: number; letter: string } | null {
  for (let i = 0; i < clue.length; i++) {
    const r = clue.direction === 'across' ? clue.startRow : clue.startRow + i;
    const c = clue.direction === 'across' ? clue.startCol + i : clue.startCol;
    if (state.filledGrid[r]![c] !== clue.answer[i]) {
      state.filledGrid[r]![c] = clue.answer[i]!;
      return { row: r, col: c, letter: clue.answer[i]! };
    }
  }
  return null;
}

// ─── 입력 파싱: "row,col,letter" ──────────────────────────────────────────────

function parseInput(input: string): [number, number, string] {
  const parts = input.split(',');
  if (parts.length !== 3) throw new AppError('INVALID_INPUT', '입력 형식은 "row,col,letter" 입니다');
  const row = parseInt(parts[0]!, 10);
  const col = parseInt(parts[1]!, 10);
  const letter = parts[2]!.trim().toUpperCase();
  if (isNaN(row) || isNaN(col) || letter.length !== 1 || !/[A-Z]/.test(letter)) {
    throw new AppError('INVALID_INPUT', '유효하지 않은 입력입니다');
  }
  const size = CROSSWORD.GRID_SIZE;
  if (row < 0 || row >= size || col < 0 || col >= size) {
    throw new AppError('INVALID_INPUT', '격자 범위를 벗어난 위치입니다');
  }
  return [row, col, letter];
}

// ─── GameModule 구현 ─────────────────────────────────────────────────────────

export const crosswordService: GameModule = {
  gameType: 'crossword',

  createGame(options): GameSession {
    const difficulty = typeof options?.['difficulty'] === 'string' ? options['difficulty'] : undefined;
    const puzzle = pickPuzzle(difficulty);
    const grid = buildGrid(puzzle);
    const clues = buildClues(puzzle, grid);
    const size = CROSSWORD.GRID_SIZE;
    const filledGrid: (string | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));

    const state: CrosswordState = {
      grid,
      clues,
      filledGrid,
      solvedClues: [],
      checkCount: 0,
      hintCount: 0,
      maxHints: CROSSWORD.MAX_HINTS,
      puzzleId: puzzle.id,
      difficulty: puzzle.difficulty,
    };

    return {
      id: randomUUID(),
      gameType: 'crossword',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as CrosswordState;
    const [row, col, letter] = parseInput(input);

    const cell = state.grid[row]![col]!;
    if (cell.isBlocked) throw new AppError('INVALID_CELL', '블랙 칸에는 입력할 수 없습니다');

    state.filledGrid[row]![col] = letter;
    session.attempts++;

    state.solvedClues = computeSolvedClues(state);
    const isComplete = checkComplete(state);

    if (isComplete) {
      session.isActive = false;
      session.isWon = true;
    }

    const resultData: Record<string, unknown> = {
      row,
      col,
      letter,
      isCorrect: null,
      solvedClues: state.solvedClues,
      isComplete,
    };

    return {
      attempt: session.attempts,
      input,
      result: resultData,
      isCorrect: isComplete,
      isGameOver: isComplete,
    };
  },

  getPublicView(session): Record<string, unknown> {
    const state = session.state as CrosswordState;
    return {
      id: session.id,
      gameType: 'crossword',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      gridSize: CROSSWORD.GRID_SIZE,
      puzzleId: state.puzzleId,
      difficulty: state.difficulty,
      gridMeta: state.grid.map(row => row.map(cell => ({
        isBlocked: cell.isBlocked,
        number: cell.number ?? null,
      }))),
      filledGrid: state.filledGrid,
      clues: state.clues.map(c => ({
        number: c.number,
        direction: c.direction,
        clue: c.clue,
        length: c.length,
        startRow: c.startRow,
        startCol: c.startCol,
      })),
      solvedClues: state.solvedClues,
      hintCount: state.hintCount,
      maxHints: state.maxHints,
      checkCount: state.checkCount,
      createdAt: session.createdAt,
    };
  },
};

// ─── 내부 유틸 (라우터에서 사용) ───────────────────────────────────────────────

export { revealFirstEmpty };
