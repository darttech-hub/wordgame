import { create } from 'zustand';
import { api, type SpellingBeeGame, type SpellingBeeFinishResult } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface SpellingBeeStore {
  game: SpellingBeeGame | null;
  currentInput: string;
  isLoading: boolean;
  error: string | null;
  lastWord: { word: string; score: number; isPangram: boolean } | null;
  finishResult: SpellingBeeFinishResult | null;
  outerOrder: number[]; // outer letters 표시 순서 (shuffle용)

  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  finishGame: () => Promise<void>;
  addLetter: (letter: string) => void;
  removeLetter: () => void;
  shuffleOuter: () => void;
  clearError: () => void;
  reset: () => void;
}

export const useSpellingBeeStore = create<SpellingBeeStore>((set, get) => ({
  game: null,
  currentInput: '',
  isLoading: false,
  error: null,
  lastWord: null,
  finishResult: null,
  outerOrder: [0, 1, 2, 3, 4, 5],

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.spellingbee.start(playerId);
      set({
        game,
        currentInput: '',
        lastWord: null,
        finishResult: null,
        outerOrder: [0, 1, 2, 3, 4, 5],
        isLoading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  submitGuess: async () => {
    const { game, currentInput } = get();
    if (!game || !game.isActive || !currentInput) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.spellingbee.guess(game.id, currentInput);
      const updated = await api.spellingbee.get(game.id);
      set({
        game: updated,
        currentInput: '',
        lastWord: {
          word: result.result.word,
          score: result.result.score,
          isPangram: result.result.isPangram,
        },
        isLoading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false, currentInput: '' });
    }
  },

  finishGame: async () => {
    const { game } = get();
    if (!game || !game.isActive) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.spellingbee.finish(game.id);
      const updated = await api.spellingbee.get(game.id);
      set({ game: updated, finishResult: result, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  addLetter: (letter: string) => {
    const { game, currentInput } = get();
    if (!game || !game.isActive) return;
    set({ currentInput: currentInput + letter.toUpperCase(), error: null });
  },

  removeLetter: () => {
    const { currentInput } = get();
    set({ currentInput: currentInput.slice(0, -1), error: null });
  },

  shuffleOuter: () => {
    const arr = [0, 1, 2, 3, 4, 5];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j]!, arr[i]!];
    }
    set({ outerOrder: arr });
  },

  clearError: () => set({ error: null }),

  reset: () => set({
    game: null,
    currentInput: '',
    error: null,
    lastWord: null,
    finishResult: null,
    outerOrder: [0, 1, 2, 3, 4, 5],
  }),
}));
