import { create } from 'zustand';
import { api, type WordSearchGame, type WordPlacement } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface DragPos {
  row: number;
  col: number;
}

interface WordSearchStore {
  game: WordSearchGame | null;
  dragStart: DragPos | null;
  dragEnd: DragPos | null;
  isDragging: boolean;
  hintedPlacements: WordPlacement[];
  isLoading: boolean;
  error: string | null;
  startGame: (theme?: string) => Promise<void>;
  startDrag: (row: number, col: number) => void;
  updateDrag: (row: number, col: number) => void;
  endDrag: () => Promise<void>;
  requestHint: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

export const useWordSearchStore = create<WordSearchStore>((set, get) => ({
  game: null,
  dragStart: null,
  dragEnd: null,
  isDragging: false,
  hintedPlacements: [],
  isLoading: false,
  error: null,

  startGame: async (theme?: string) => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.wordsearch.start(theme, playerId);
      set({
        game,
        dragStart: null,
        dragEnd: null,
        isDragging: false,
        hintedPlacements: [],
        isLoading: false,
        error: null,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  startDrag: (row: number, col: number) => {
    set({ dragStart: { row, col }, dragEnd: { row, col }, isDragging: true, error: null });
  },

  updateDrag: (row: number, col: number) => {
    const { isDragging } = get();
    if (!isDragging) return;
    set({ dragEnd: { row, col } });
  },

  endDrag: async () => {
    const { game, dragStart, dragEnd } = get();
    if (!game || !dragStart || !dragEnd) {
      set({ isDragging: false, dragStart: null, dragEnd: null });
      return;
    }

    set({ isDragging: false });

    // Only submit if it's a valid line (same row, col, or diagonal)
    const dr = dragEnd.row - dragStart.row;
    const dc = dragEnd.col - dragStart.col;
    const absDr = Math.abs(dr);
    const absDc = Math.abs(dc);

    const isLine = dr === 0 || dc === 0 || absDr === absDc;
    if (!isLine || (dr === 0 && dc === 0)) {
      set({ dragStart: null, dragEnd: null });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      await api.wordsearch.guess(
        game.id,
        dragStart.row,
        dragStart.col,
        dragEnd.row,
        dragEnd.col,
      );
      const updated = await api.wordsearch.get(game.id);
      set({ game: updated, isLoading: false });
      return;
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    } finally {
      set({ dragStart: null, dragEnd: null });
    }
  },

  requestHint: async () => {
    const { game } = get();
    if (!game || !game.isActive) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.wordsearch.hint(game.id);
      set(state => ({
        hintedPlacements: [...state.hintedPlacements, result.placement],
        game: state.game ? { ...state.game, hintCount: result.hintCount } : null,
        isLoading: false,
      }));
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),

  reset: () => {
    set({
      game: null,
      dragStart: null,
      dragEnd: null,
      isDragging: false,
      hintedPlacements: [],
      isLoading: false,
      error: null,
    });
  },
}));
