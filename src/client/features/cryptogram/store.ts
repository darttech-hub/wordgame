import { create } from 'zustand';
import { api, type CryptogramGame } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface CryptogramStore {
  game: CryptogramGame | null;
  selectedCipherLetter: string | null;
  errorLetters: string[];
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  selectCipherLetter: (letter: string) => void;
  submitMapping: (plainLetter: string) => Promise<void>;
  requestHint: () => Promise<void>;
  checkErrors: () => Promise<void>;
  clearErrors: () => void;
  reset: () => void;
}

export const useCryptogramStore = create<CryptogramStore>((set, get) => ({
  game: null,
  selectedCipherLetter: null,
  errorLetters: [],
  isLoading: false,
  error: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.cryptogram.start(playerId);
      set({ game, selectedCipherLetter: null, errorLetters: [], isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  selectCipherLetter: (letter: string) => {
    const { selectedCipherLetter } = get();
    set({
      selectedCipherLetter: selectedCipherLetter === letter ? null : letter,
      errorLetters: [],
    });
  },

  submitMapping: async (plainLetter: string) => {
    const { game, selectedCipherLetter } = get();
    if (!game || !game.isActive || !selectedCipherLetter) return;
    set({ isLoading: true, error: null });
    try {
      await api.cryptogram.guess(game.id, selectedCipherLetter, plainLetter);
      const updated = await api.cryptogram.get(game.id);
      set({ game: updated, selectedCipherLetter: null, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  requestHint: async () => {
    const { game } = get();
    if (!game || !game.isActive) return;
    set({ isLoading: true, error: null });
    try {
      await api.cryptogram.hint(game.id);
      const updated = await api.cryptogram.get(game.id);
      set({ game: updated, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  checkErrors: async () => {
    const { game } = get();
    if (!game) return;
    set({ isLoading: true });
    try {
      const result = await api.cryptogram.check(game.id);
      set({ errorLetters: result.errorLetters, isLoading: false });
      // Clear error highlight after 2s
      setTimeout(() => set({ errorLetters: [] }), 2000);
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  clearErrors: () => set({ errorLetters: [] }),

  reset: () => set({ game: null, selectedCipherLetter: null, errorLetters: [], error: null }),
}));
