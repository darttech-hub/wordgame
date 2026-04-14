import { create } from 'zustand';
import { api } from '../../lib/api.js';

const STORAGE_KEY_ID = 'word_game_player_id';
const STORAGE_KEY_NAME = 'word_game_player_name';

interface PlayerStore {
  playerId: string | null;
  playerName: string | null;
  isLoading: boolean;
  init: () => void;
  login: (name: string) => Promise<void>;
  logout: () => void;
}

export const usePlayerStore = create<PlayerStore>((set) => ({
  playerId: null,
  playerName: null,
  isLoading: false,

  init: () => {
    const id = localStorage.getItem(STORAGE_KEY_ID);
    const name = localStorage.getItem(STORAGE_KEY_NAME);
    if (id && name) {
      set({ playerId: id, playerName: name });
    }
  },

  login: async (name: string) => {
    set({ isLoading: true });
    try {
      const player = await api.players.login(name);
      localStorage.setItem(STORAGE_KEY_ID, player.id);
      localStorage.setItem(STORAGE_KEY_NAME, player.name);
      set({ playerId: player.id, playerName: player.name, isLoading: false });
    } catch {
      set({ isLoading: false });
      throw new Error('로그인에 실패했습니다');
    }
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY_ID);
    localStorage.removeItem(STORAGE_KEY_NAME);
    set({ playerId: null, playerName: null });
  },
}));
