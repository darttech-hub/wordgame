import { create } from 'zustand';
import { api, type WordChainGame } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

export interface ChainEntry {
  word: string;
  index: number;
}

interface WordChainStore {
  game: WordChainGame | null;
  currentInput: string;
  timeLeft: number;
  isLoading: boolean;
  error: string | null;
  chainHistory: ChainEntry[];
  timerId: ReturnType<typeof setInterval> | null;

  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  giveUp: () => Promise<void>;
  tick: () => void;
  setInput: (v: string) => void;
  clearError: () => void;
  reset: () => void;
}

export const useWordChainStore = create<WordChainStore>((set, get) => ({
  game: null,
  currentInput: '',
  timeLeft: 30,
  isLoading: false,
  error: null,
  chainHistory: [],
  timerId: null,

  startGame: async () => {
    const { timerId } = get();
    if (timerId) clearInterval(timerId);
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.wordchain.start(playerId);
      const history: ChainEntry[] = [{ word: game.startWord, index: 0 }];
      const id = setInterval(() => get().tick(), 1000);
      set({
        game,
        currentInput: '',
        timeLeft: game.timeLimit,
        chainHistory: history,
        timerId: id,
        isLoading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  submitGuess: async () => {
    const { game, currentInput } = get();
    if (!game || !game.isActive || !currentInput.trim()) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.wordchain.guess(game.id, currentInput);
      const updated = await api.wordchain.get(game.id);
      const newEntry: ChainEntry = {
        word: result.result.word,
        index: result.result.chainLength,
      };
      set(s => ({
        game: updated,
        currentInput: '',
        timeLeft: updated.timeLimit,
        chainHistory: [...s.chainHistory, newEntry],
        isLoading: false,
      }));
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false, currentInput: '' });
    }
  },

  giveUp: async () => {
    const { game, timerId } = get();
    if (!game || !game.isActive) return;
    if (timerId) clearInterval(timerId);
    set({ isLoading: true, error: null });
    try {
      await api.wordchain.giveUp(game.id);
      const updated = await api.wordchain.get(game.id);
      set({ game: updated, timerId: null, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  tick: () => {
    const { game, timerId } = get();
    if (!game || !game.isActive) {
      if (timerId) clearInterval(timerId);
      set({ timerId: null });
      return;
    }
    set(s => {
      const next = s.timeLeft - 1;
      if (next <= 0) {
        if (s.timerId) clearInterval(s.timerId);
        // 시간 초과: 다음 guess 시 서버에서 TIME_OVER 처리
        return { timeLeft: 0, timerId: null };
      }
      return { timeLeft: next };
    });
  },

  setInput: (v: string) => set({ currentInput: v.toUpperCase(), error: null }),

  clearError: () => set({ error: null }),

  reset: () => {
    const { timerId } = get();
    if (timerId) clearInterval(timerId);
    set({
      game: null,
      currentInput: '',
      timeLeft: 30,
      error: null,
      chainHistory: [],
      timerId: null,
    });
  },
}));
