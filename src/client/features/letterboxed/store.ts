import { create } from 'zustand';
import { api, type LetterboxedGame, type LetterboxedGuessResult } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface LetterboxedStore {
  game: LetterboxedGame | null;
  currentInput: string;
  isLoading: boolean;
  error: string | null;
  lastResult: LetterboxedGuessResult | null;
  startGame: () => Promise<void>;
  submitWord: () => Promise<void>;
  resetChain: () => Promise<void>;
  setInput: (v: string) => void;
  addLetter: (letter: string) => void;
  reset: () => void;
}

export const useLetterboxedStore = create<LetterboxedStore>((set, get) => ({
  game: null,
  currentInput: '',
  isLoading: false,
  error: null,
  lastResult: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.letterboxed.start(playerId);
      set({ game, currentInput: '', lastResult: null, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  submitWord: async () => {
    const { game, currentInput } = get();
    if (!game || !game.isActive || !currentInput.trim()) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.letterboxed.guess(game.id, currentInput.trim());
      const updated = await api.letterboxed.get(game.id);
      set({ game: updated, currentInput: '', lastResult: result, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  resetChain: async () => {
    const { game } = get();
    if (!game || !game.isActive) return;
    set({ isLoading: true });
    try {
      await api.letterboxed.reset(game.id);
      const updated = await api.letterboxed.get(game.id);
      set({ game: updated, currentInput: '', lastResult: null, isLoading: false, error: null });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  setInput: (v: string) => {
    const { game } = get();
    if (!game) return;
    set({ currentInput: v.toUpperCase(), error: null });
  },

  addLetter: (letter: string) => {
    const { currentInput } = get();
    set({ currentInput: currentInput + letter, error: null });
  },

  reset: () => set({ game: null, currentInput: '', lastResult: null, error: null }),
}));
