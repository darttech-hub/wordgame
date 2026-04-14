import { create } from 'zustand';
import { api, type ScrambleGame, type ScrambleGuessResult } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface ScrambleStore {
  game: ScrambleGame | null;
  currentInput: string;
  timeLeft: number;       // 클라이언트 카운트다운
  isLoading: boolean;
  error: string | null;
  lastResult: ScrambleGuessResult | null;
  timerId: ReturnType<typeof setInterval> | null;

  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  requestHint: () => Promise<void>;
  tick: () => void;
  setInput: (v: string) => void;
  clearError: () => void;
  reset: () => void;
}

export const useScrambleStore = create<ScrambleStore>((set, get) => ({
  game: null,
  currentInput: '',
  timeLeft: 60,
  isLoading: false,
  error: null,
  lastResult: null,
  timerId: null,

  startGame: async () => {
    const { timerId } = get();
    if (timerId) clearInterval(timerId);
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.scramble.start(playerId);
      const id = setInterval(() => get().tick(), 1000);
      set({
        game,
        currentInput: '',
        timeLeft: game.timeLimit,
        lastResult: null,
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
      const result = await api.scramble.guess(game.id, currentInput);
      const updated = await api.scramble.get(game.id);
      if (!updated.isActive) {
        // 게임 종료: 타이머 정지
        const { timerId } = get();
        if (timerId) clearInterval(timerId);
        set({ game: updated, lastResult: result, currentInput: '', timerId: null, isLoading: false });
      } else {
        set({ game: updated, lastResult: result, currentInput: '', isLoading: false });
      }
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false, currentInput: '' });
    }
  },

  requestHint: async () => {
    const { game } = get();
    if (!game || !game.isActive) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.scramble.hint(game.id);
      const updated = await api.scramble.get(game.id);
      set({ game: { ...updated, hints: result.hints, hintCount: result.hintCount }, isLoading: false });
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
      timeLeft: 60,
      error: null,
      lastResult: null,
      timerId: null,
    });
  },
}));
