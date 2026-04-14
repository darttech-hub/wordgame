import { BOGGLE } from '../../../shared/constants.js';
import type { BoggleCell } from '../../../shared/types.js';
import { BOGGLE_WORD_SET } from './words.js';

// ─── Trie for efficient prefix checking ───────────────────────────────────────

class TrieNode {
  children = new Map<string, TrieNode>();
  isEnd = false;
}

function buildTrie(words: string[]): TrieNode {
  const root = new TrieNode();
  for (const word of words) {
    let node = root;
    for (const ch of word) {
      if (!node.children.has(ch)) node.children.set(ch, new TrieNode());
      node = node.children.get(ch)!;
    }
    node.isEnd = true;
  }
  return root;
}

let _trie: TrieNode | null = null;
function getTrie(): TrieNode {
  if (!_trie) _trie = buildTrie([...BOGGLE_WORD_SET]);
  return _trie;
}

export function hasPrefix(prefix: string): boolean {
  let node = getTrie();
  for (const ch of prefix) {
    if (!node.children.has(ch)) return false;
    node = node.children.get(ch)!;
  }
  return true;
}

// ─── Letter frequency (Boggle dice approximation) ─────────────────────────────

const LETTER_FREQ =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export function generateGrid(): string[][] {
  const N = BOGGLE.GRID_SIZE;
  let letters: string[] = [];

  // ensure at least MIN_VOWELS vowels
  const vowelPool = ['A', 'E', 'I', 'O', 'U'];
  for (let i = 0; i < BOGGLE.MIN_VOWELS; i++) {
    letters.push(vowelPool[Math.floor(Math.random() * vowelPool.length)]!);
  }
  while (letters.length < N * N) {
    letters.push(LETTER_FREQ[Math.floor(Math.random() * LETTER_FREQ.length)]!);
  }

  // ensure vowel count doesn't exceed grid size - 4 consonants minimum
  let vowelCount = letters.filter(l => VOWELS.has(l)).length;
  if (vowelCount > N * N - 4) {
    letters = letters.map(l => (VOWELS.has(l) && vowelCount-- > N * N - 4)
      ? 'S' : l);
  }

  // Fisher-Yates shuffle
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j]!, letters[i]!];
  }

  const grid: string[][] = [];
  for (let r = 0; r < N; r++) {
    grid.push(letters.slice(r * N, (r + 1) * N));
  }
  return grid;
}

// ─── DFS to find all valid words in the grid ──────────────────────────────────

const DIRS: [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function findAllWords(grid: string[][]): Set<string> {
  const N = grid.length;
  const results = new Set<string>();

  const dfs = (
    path: BoggleCell[],
    word: string,
    visited: boolean[][],
    trieNode: TrieNode,
  ) => {
    if (word.length >= BOGGLE.MIN_WORD_LENGTH && trieNode.isEnd) {
      results.add(word);
    }
    const { row, col } = path[path.length - 1]!;
    for (const [dr, dc] of DIRS) {
      const nr = row + dr, nc = col + dc;
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
      if (visited[nr]![nc]) continue;
      const ch = grid[nr]![nc]!;
      const nextNode = trieNode.children.get(ch);
      if (!nextNode) continue;
      visited[nr]![nc] = true;
      dfs([...path, { row: nr, col: nc }], word + ch, visited, nextNode);
      visited[nr]![nc] = false;
    }
  };

  const trie = getTrie();
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const ch = grid[r]![c]!;
      const startNode = trie.children.get(ch);
      if (!startNode) continue;
      const visited = Array.from({ length: N }, () => Array(N).fill(false) as boolean[]);
      visited[r]![c] = true;
      dfs([{ row: r, col: c }], ch, visited, startNode);
    }
  }

  return results;
}

// ─── Validate a player-submitted path ─────────────────────────────────────────

export function validatePath(path: BoggleCell[], word: string, grid: string[][]): boolean {
  if (path.length !== word.length) return false;
  const N = grid.length;
  const usedKeys = new Set<string>();

  for (let i = 0; i < path.length; i++) {
    const { row, col } = path[i]!;
    if (row < 0 || row >= N || col < 0 || col >= N) return false;
    const key = `${row},${col}`;
    if (usedKeys.has(key)) return false; // duplicate cell
    if (grid[row]![col] !== word[i]) return false; // letter mismatch
    if (i > 0) {
      const prev = path[i - 1]!;
      const dr = Math.abs(row - prev.row);
      const dc = Math.abs(col - prev.col);
      if (dr > 1 || dc > 1 || (dr === 0 && dc === 0)) return false; // not adjacent
    }
    usedKeys.add(key);
  }
  return true;
}

// ─── Score a word ─────────────────────────────────────────────────────────────

export function scoreWord(word: string): number {
  const len = word.length;
  if (len >= 8) return BOGGLE.LONG_WORD_SCORE;
  return (BOGGLE.SCORES as Record<number, number>)[len] ?? 0;
}
