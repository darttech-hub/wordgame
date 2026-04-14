import { create } from 'zustand';
import { api, type BaseballGame } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface BaseballStore {
  game: BaseballGame | null;
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  submitGuess: (input: string) => Promise<void>;
  endGame: () => Promise<void>;
  reset: () => void;
}

export const useBaseballStore = create<BaseballStore>((set, get) => ({
  game: null,
  isLoading: false,
  error: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.baseball.start(playerId);
      set({ game, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  submitGuess: async (input: string) => {
    const { game } = get();
    if (!game) return;
    set({ isLoading: true, error: null });
    try {
      await api.baseball.guess(game.id, input);
      const updated = await api.baseball.get(game.id);
      set({ game: updated, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  endGame: async () => {
    const { game } = get();
    if (!game) return;
    set({ isLoading: true, error: null });
    try {
      const { answer } = await api.baseball.end(game.id);
      const updated = await api.baseball.get(game.id);
      set({ game: { ...updated, answer }, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  reset: () => set({ game: null, error: null }),
}));
