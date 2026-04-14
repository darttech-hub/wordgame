import { create } from 'zustand';
import { api, type BoggleGame, type BoggleGuessResult, type BoggleCellPos, type BoggleFinishResult } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface BoggleStore {
  game: BoggleGame | null;
  selectedPath: BoggleCellPos[];
  currentWord: string;
  timeLeft: number;
  isLoading: boolean;
  error: string | null;
  lastResult: BoggleGuessResult | null;
  finishResult: BoggleFinishResult | null;
  startGame: () => Promise<void>;
  selectCell: (row: number, col: number) => void;
  clearSelection: () => void;
  submitWord: () => Promise<void>;
  finishGame: () => Promise<void>;
  tick: () => void;
  reset: () => void;
}

export const useBoggleStore = create<BoggleStore>((set, get) => ({
  game: null,
  selectedPath: [],
  currentWord: '',
  timeLeft: 180,
  isLoading: false,
  error: null,
  lastResult: null,
  finishResult: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.boggle.start(playerId);
      set({ game, selectedPath: [], currentWord: '', timeLeft: game.timeLeft, lastResult: null, finishResult: null, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  selectCell: (row: number, col: number) => {
    const { game, selectedPath } = get();
    if (!game || !game.isActive) return;
    const alreadyIdx = selectedPath.findIndex(p => p.row === row && p.col === col);
    if (alreadyIdx >= 0) {
      // deselect from this point
      const newPath = selectedPath.slice(0, alreadyIdx);
      const newWord = newPath.map(p => game.grid[p.row]![p.col]!).join('');
      set({ selectedPath: newPath, currentWord: newWord });
    } else {
      const newPath = [...selectedPath, { row, col }];
      const newWord = newPath.map(p => game.grid[p.row]![p.col]!).join('');
      set({ selectedPath: newPath, currentWord: newWord, error: null });
    }
  },

  clearSelection: () => set({ selectedPath: [], currentWord: '', error: null }),

  submitWord: async () => {
    const { game, currentWord, selectedPath } = get();
    if (!game || !game.isActive || currentWord.length < 3) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.boggle.guess(game.id, currentWord, selectedPath);
      const updated = await api.boggle.get(game.id);
      set({ game: updated, selectedPath: [], currentWord: '', lastResult: result, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false, selectedPath: [], currentWord: '' });
    }
  },

  finishGame: async () => {
    const { game } = get();
    if (!game || !game.isActive) return;
    set({ isLoading: true });
    try {
      const result = await api.boggle.finish(game.id);
      const updated = await api.boggle.get(game.id);
      set({ game: updated, finishResult: result, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  tick: () => {
    const { timeLeft, game, finishGame } = get();
    if (!game?.isActive) return;
    const next = timeLeft - 1;
    set({ timeLeft: Math.max(0, next) });
    if (next <= 0) finishGame();
  },

  reset: () => set({ game: null, selectedPath: [], currentWord: '', timeLeft: 180, lastResult: null, finishResult: null, error: null }),
}));
