import { create } from 'zustand';
import { api, type ConnectionsGame, type ConnectionsGuessResult } from '../../lib/api.js';
import { usePlayerStore } from '../player/store.js';

interface ConnectionsStore {
  game: ConnectionsGame | null;
  selectedWords: string[];
  lastResult: ConnectionsGuessResult | null;
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  toggleWord: (word: string) => void;
  submitGuess: () => Promise<void>;
  shuffleWords: () => void;
  reset: () => void;
}

export const useConnectionsStore = create<ConnectionsStore>((set, get) => ({
  game: null,
  selectedWords: [],
  lastResult: null,
  isLoading: false,
  error: null,

  startGame: async () => {
    set({ isLoading: true, error: null });
    try {
      const { playerId } = usePlayerStore.getState();
      const game = await api.connections.start(playerId);
      set({ game, selectedWords: [], lastResult: null, isLoading: false });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false });
    }
  },

  toggleWord: (word: string) => {
    const { game, selectedWords } = get();
    if (!game || !game.isActive) return;

    // Cannot select already-solved words
    const solvedWords = game.solvedGroupDetails.flatMap(g => g.words);
    if (solvedWords.includes(word)) return;

    if (selectedWords.includes(word)) {
      set({ selectedWords: selectedWords.filter(w => w !== word), error: null });
    } else if (selectedWords.length < 4) {
      set({ selectedWords: [...selectedWords, word], error: null });
    }
  },

  submitGuess: async () => {
    const { game, selectedWords } = get();
    if (!game || !game.isActive || selectedWords.length !== 4) return;
    set({ isLoading: true, error: null });
    try {
      const result = await api.connections.guess(game.id, selectedWords);
      const updated = await api.connections.get(game.id);
      set({
        game: updated,
        selectedWords: [],
        lastResult: result,
        isLoading: false,
      });
    } catch (e) {
      set({ error: (e as Error).message, isLoading: false, selectedWords: [] });
    }
  },

  shuffleWords: () => {
    const { game } = get();
    if (!game) return;
    // Shuffle remaining (unsolved) words visually
    const solvedWords = game.solvedGroupDetails.flatMap(g => g.words);
    const remaining = game.shuffledWords.filter(w => !solvedWords.includes(w));
    const shuffled = [...remaining];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    set({
      game: {
        ...game,
        shuffledWords: [...solvedWords, ...shuffled],
      },
      selectedWords: [],
    });
  },

  reset: () => {
    set({ game: null, selectedWords: [], lastResult: null, error: null });
  },
}));
