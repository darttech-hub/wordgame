import { create } from 'zustand';
import { api, type HangmanGame } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface HangmanStore {
  game: HangmanGame | null;
  isLoading: boolean;
  error: string | null;
  startGame: (category?: string) => Promise<void>;
  guessLetter: (letter: string) => Promise<void>;
  reset: () => void;
}

export const useHangmanStore = create<HangmanStore>((set, get) => ({
  game: null,
  isLoading: false,
  error: null,

  startGame: async (category?: string) => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.hangman.start(category, playerId);
      set({ game, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  guessLetter: async (letter: string) => {
    const { game } = get();
    if (!game) return;
    set({ error: null });
    try {
      await api.hangman.guess(game.id, letter);
      const updated = await api.hangman.get(game.id);
      set({ game: updated });
    } catch (e) {
      set({ error: (e as Error).message });
    }
  },

  reset: () => set({ game: null, error: null }),
}));
