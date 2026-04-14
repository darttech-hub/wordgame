import { create } from 'zustand';
import { api, type WordleGame, type TileStatus } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface WordleStore {
  game: WordleGame | null;
  currentGuess: string;
  letterStatuses: Record<string, TileStatus>;
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  addLetter: (letter: string) => void;
  removeLetter: () => void;
  reset: () => void;
}

function buildLetterStatuses(game: WordleGame): Record<string, TileStatus> {
  const statuses: Record<string, TileStatus> = {};
  const priority: Record<TileStatus, number> = { correct: 3, present: 2, absent: 1 };

  for (const guess of game.guesses) {
    for (const tile of guess.result.tiles) {
      const cur = statuses[tile.letter];
      if (!cur || priority[tile.status] > priority[cur]) {
        statuses[tile.letter] = tile.status;
      }
    }
  }
  return statuses;
}

export const useWordleStore = create<WordleStore>((set, get) => ({
  game: null,
  currentGuess: '',
  letterStatuses: {},
  isLoading: false,
  error: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.wordle.start(playerId);
      set({ game, currentGuess: '', letterStatuses: {}, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  submitGuess: async () => {
    const { game, currentGuess } = get();
    if (!game || currentGuess.length !== game.wordLength) return;
    set({ isLoading: true, error: null });
    try {
      await api.wordle.guess(game.id, currentGuess);
      const updated = await api.wordle.get(game.id);
      set({
        game: updated,
        currentGuess: '',
        letterStatuses: buildLetterStatuses(updated),
        isLoading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  addLetter: (letter: string) => {
    const { game, currentGuess } = get();
    if (!game || !game.isActive) return;
    if (currentGuess.length < game.wordLength) {
      set({ currentGuess: currentGuess + letter, error: null });
    }
  },

  removeLetter: () => {
    const { currentGuess } = get();
    if (currentGuess.length > 0) {
      set({ currentGuess: currentGuess.slice(0, -1), error: null });
    }
  },

  reset: () => set({ game: null, currentGuess: '', letterStatuses: {}, error: null }),
}));
