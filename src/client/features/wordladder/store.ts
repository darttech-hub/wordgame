import { create } from 'zustand';
import { api, type WordLadderGame, type WordLadderGuessResult } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface WordLadderStore {
  game: WordLadderGame | null;
  currentInput: string;
  isLoading: boolean;
  error: string | null;
  lastResult: WordLadderGuessResult | null;
  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  setInput: (v: string) => void;
  reset: () => void;
}

export const useWordLadderStore = create<WordLadderStore>((set, get) => ({
  game: null,
  currentInput: '',
  isLoading: false,
  error: null,
  lastResult: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.wordladder.start(playerId);
      set({ game, currentInput: '', lastResult: null, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  submitGuess: async () => {
    const { game, currentInput } = get();
    if (!game || !game.isActive || !currentInput.trim()) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.wordladder.guess(game.id, currentInput.trim());
      const updated = await api.wordladder.get(game.id);
      set({ game: updated, currentInput: '', lastResult: result, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  setInput: (v: string) => set({ currentInput: v.toUpperCase(), error: null }),

  reset: () => set({ game: null, currentInput: '', lastResult: null, error: null }),
}));
