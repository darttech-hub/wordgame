import type { WordSearchDirection, WordPlacement } from '../../../shared/types.js';
import { WORDSEARCH } from '../../../shared/constants.js';

type Delta = [number, number];

export const DIRECTION_DELTAS: Record<WordSearchDirection, Delta> = {
  right:      [0,  1],
  left:       [0, -1],
  down:       [1,  0],
  up:         [-1, 0],
  'down-right': [1,  1],
  'down-left':  [1, -1],
  'up-right':   [-1, 1],
  'up-left':    [-1, -1],
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function canPlace(
  grid: string[][],
  word: string,
  r: number,
  c: number,
  dr: number,
  dc: number,
): boolean {
  const N = WORDSEARCH.GRID_SIZE;
  for (let i = 0; i < word.length; i++) {
    const nr = r + dr * i;
    const nc = c + dc * i;
    if (nr < 0 || nr >= N || nc < 0 || nc >= N) return false;
    const existing = grid[nr]![nc]!;
    if (existing && existing !== word[i]) return false;
  }
  return true;
}

function doPlace(
  grid: string[][],
  word: string,
  r: number,
  c: number,
  dr: number,
  dc: number,
): void {
  for (let i = 0; i < word.length; i++) {
    grid[r + dr * i]![c + dc * i] = word[i]!;
  }
}

export function placeWord(grid: string[][], word: string): WordPlacement | null {
  const dirs = shuffle(Object.keys(DIRECTION_DELTAS) as WordSearchDirection[]);
  for (const dir of dirs) {
    const [dr, dc] = DIRECTION_DELTAS[dir]!;
    for (let attempt = 0; attempt < 50; attempt++) {
      const r = Math.floor(Math.random() * WORDSEARCH.GRID_SIZE);
      const c = Math.floor(Math.random() * WORDSEARCH.GRID_SIZE);
      if (canPlace(grid, word, r, c, dr, dc)) {
        doPlace(grid, word, r, c, dr, dc);
        return { word, startRow: r, startCol: c, direction: dir };
      }
    }
  }
  return null;
}

export function generateGrid(words: string[]): { grid: string[][]; placements: WordPlacement[] } {
  const N = WORDSEARCH.GRID_SIZE;
  const grid: string[][] = Array.from({ length: N }, () => Array(N).fill(''));
  const placements: WordPlacement[] = [];
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  for (const word of words) {
    const p = placeWord(grid, word);
    if (p) placements.push(p);
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!grid[r]![c]) {
        grid[r]![c] = ALPHA[Math.floor(Math.random() * 26)]!;
      }
    }
  }

  return { grid, placements };
}
