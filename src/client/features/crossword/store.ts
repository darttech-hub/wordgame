import { create } from 'zustand';
import { api, type CrosswordGame } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface CrosswordStore {
  game: CrosswordGame | null;
  selectedCell: { row: number; col: number } | null;
  selectedClue: { number: number; direction: 'across' | 'down' } | null;
  errors: Array<{ row: number; col: number }>;
  isLoading: boolean;
  error: string | null;

  startGame: (difficulty?: string) => Promise<void>;
  selectCell: (row: number, col: number) => void;
  selectClue: (number: number, direction: 'across' | 'down') => void;
  inputLetter: (letter: string) => Promise<void>;
  deleteLetter: () => Promise<void>;
  checkAnswers: () => Promise<void>;
  requestHint: (clueNumber: number, direction: 'across' | 'down') => Promise<void>;
  reset: () => void;
}

// 선택된 셀에서 해당 방향의 클루 찾기
function findClueForCell(
  game: CrosswordGame,
  row: number,
  col: number,
  direction: 'across' | 'down',
) {
  return game.clues.find(c => {
    if (c.direction !== direction) return false;
    if (direction === 'across') {
      return c.startRow === row && col >= c.startCol && col < c.startCol + c.length;
    }
    return c.startCol === col && row >= c.startRow && row < c.startRow + c.length;
  }) ?? null;
}

// 선택된 셀에서 기본 방향 결정
function defaultDirectionForCell(
  game: CrosswordGame,
  row: number,
  col: number,
  currentDirection: 'across' | 'down',
): 'across' | 'down' {
  const hasAcross = !!findClueForCell(game, row, col, 'across');
  const hasDown = !!findClueForCell(game, row, col, 'down');

  if (hasAcross && hasDown) return currentDirection;
  if (hasAcross) return 'across';
  if (hasDown) return 'down';
  return currentDirection;
}

// 현재 방향에서 다음 빈 칸 찾기
function nextEmptyCell(
  game: CrosswordGame,
  row: number,
  col: number,
  direction: 'across' | 'down',
): { row: number; col: number } | null {
  const clue = findClueForCell(game, row, col, direction);
  if (!clue) return null;

  // 현재 칸 이후 빈 칸 탐색
  for (let i = 0; i < clue.length; i++) {
    const r = direction === 'across' ? clue.startRow : clue.startRow + i;
    const c = direction === 'across' ? clue.startCol + i : clue.startCol;
    const currentPos = direction === 'across'
      ? (r === row && c > col)
      : (c === col && r > row);
    if (currentPos && !game.gridMeta[r]![c]!.isBlocked && game.filledGrid[r]![c] === null) {
      return { row: r, col: c };
    }
  }
  // 다음 빈 칸이 없으면 첫 번째 빈 칸 반환
  for (let i = 0; i < clue.length; i++) {
    const r = direction === 'across' ? clue.startRow : clue.startRow + i;
    const c = direction === 'across' ? clue.startCol + i : clue.startCol;
    if (!game.gridMeta[r]![c]!.isBlocked && game.filledGrid[r]![c] === null) {
      return { row: r, col: c };
    }
  }
  return null;
}

// 이전 칸 찾기 (Backspace)
function prevCell(
  game: CrosswordGame,
  row: number,
  col: number,
  direction: 'across' | 'down',
): { row: number; col: number } | null {
  const clue = findClueForCell(game, row, col, direction);
  if (!clue) return null;

  let prevR = direction === 'across' ? row : row - 1;
  let prevC = direction === 'across' ? col - 1 : col;

  if (direction === 'across' && prevC < clue.startCol) return null;
  if (direction === 'down' && prevR < clue.startRow) return null;

  if (prevR >= 0 && prevC >= 0 && !game.gridMeta[prevR]![prevC]!.isBlocked) {
    return { row: prevR, col: prevC };
  }
  return null;
}

export const useCrosswordStore = create<CrosswordStore>((set, get) => ({
  game: null,
  selectedCell: null,
  selectedClue: null,
  errors: [],
  isLoading: false,
  error: null,

  startGame: async (difficulty?: string) => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.crossword.start(difficulty, playerId);
      set({ game, selectedCell: null, selectedClue: null, errors: [], isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  selectCell: (row: number, col: number) => {
    const { game, selectedCell, selectedClue } = get();
    if (!game) return;
    const meta = game.gridMeta[row]![col]!;
    if (meta.isBlocked) return;

    // 같은 칸 다시 클릭하면 방향 토글
    const currentDir = selectedClue?.direction ?? 'across';
    let newDir: 'across' | 'down' = currentDir;
    if (selectedCell?.row === row && selectedCell?.col === col) {
      newDir = currentDir === 'across' ? 'down' : 'across';
    }

    newDir = defaultDirectionForCell(game, row, col, newDir);
    const clue = findClueForCell(game, row, col, newDir);

    set({
      selectedCell: { row, col },
      selectedClue: clue ? { number: clue.number, direction: clue.direction } : null,
      errors: [],
    });
  },

  selectClue: (number: number, direction: 'across' | 'down') => {
    const { game } = get();
    if (!game) return;
    const clue = game.clues.find(c => c.number === number && c.direction === direction);
    if (!clue) return;

    set({
      selectedClue: { number, direction },
      selectedCell: { row: clue.startRow, col: clue.startCol },
      errors: [],
    });
  },

  inputLetter: async (letter: string) => {
    const { game, selectedCell, selectedClue } = get();
    if (!game || !selectedCell || !game.isActive) return;
    const { row, col } = selectedCell;

    set({ isLoading: true, error: null });
    try {
      await api.crossword.guess(game.id, row, col, letter);
      const updated = await api.crossword.get(game.id);

      // 다음 칸으로 이동
      const direction = selectedClue?.direction ?? 'across';
      const next = nextEmptyCell(updated, row, col, direction);
      const nextClue = next ? findClueForCell(updated, next.row, next.col, direction) : null;

      set({
        game: updated,
        selectedCell: next ?? selectedCell,
        selectedClue: nextClue
          ? { number: nextClue.number, direction: nextClue.direction }
          : selectedClue,
        isLoading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  deleteLetter: async () => {
    const { game, selectedCell, selectedClue } = get();
    if (!game || !selectedCell || !game.isActive) return;
    const { row, col } = selectedCell;

    // 현재 칸에 글자가 있으면 지우기, 없으면 이전 칸으로 이동 후 지우기
    const current = game.filledGrid[row]![col];
    const direction = selectedClue?.direction ?? 'across';
    const targetCell = current !== null ? selectedCell : (prevCell(game, row, col, direction) ?? selectedCell);

    if (game.filledGrid[targetCell.row]![targetCell.col] === null) return;

    set({ isLoading: true, error: null });
    try {
      // 빈 문자 대신 서버에서 null 처리할 수 없으므로 공백(' ') 대신 '#' 같은 특수 처리가 필요.
      // 여기서는 백엔드에 "_" (빈값 표시)를 보내지 않고 로컬에서 filledGrid를 직접 업데이트 후
      // 서버에는 빈 칸 삭제 guess를 보냄 — 설계상 input: "row,col," 형식으로 빈 글자 전달
      await api.crossword.guess(game.id, targetCell.row, targetCell.col, ' ');
      const updated = await api.crossword.get(game.id);
      set({
        game: updated,
        selectedCell: targetCell,
        isLoading: false,
      });
    } catch (e) {
      // 삭제 실패 시 에러 무시 (이미 없는 경우)
      set({ isLoading: false });
    }
  },

  checkAnswers: async () => {
    const { game } = get();
    if (!game) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.crossword.check(game.id);
      const updated = await api.crossword.get(game.id);
      set({ game: updated, errors: result.errors, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  requestHint: async (clueNumber: number, direction: 'across' | 'down') => {
    const { game } = get();
    if (!game) return;
    set({ isLoading: true, error: null });
    try {
      await api.crossword.hint(game.id, clueNumber, direction);
      const updated = await api.crossword.get(game.id);
      set({ game: updated, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  reset: () => set({ game: null, selectedCell: null, selectedClue: null, errors: [], error: null }),
}));
