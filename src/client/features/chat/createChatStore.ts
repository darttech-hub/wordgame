import { create } from 'zustand';
import type { UseBoundStore, StoreApi } from 'zustand';
import { getChatSocket } from '../../lib/socket.js';
import { usePlayerStore } from '../player/store.js';
import type { ChatMessage } from '../../../shared/chat.types.js';

interface ChatStore {
  messages: ChatMessage[];
  isOpen: boolean;
  isConnected: boolean;
  onlineCount: number;
  inputText: string;
  unreadCount: number;
  connect: () => void;
  disconnect: () => void;
  sendMessage: () => void;
  setInputText: (text: string) => void;
  togglePanel: () => void;
}

type BoundChatStore = UseBoundStore<StoreApi<ChatStore>>;

const storeCache = new Map<string, BoundChatStore>();

export function createChatStore(namespace = '/chat'): BoundChatStore {
  if (storeCache.has(namespace)) {
    return storeCache.get(namespace)!;
  }

  const socket = getChatSocket(namespace);

  const store = create<ChatStore>((set, get) => {
    socket.on('connect', () => {
      set({ isConnected: true });
      const { playerId, playerName } = usePlayerStore.getState();
      if (playerId && playerName) {
        socket.emit('chat:join', { playerId, playerName });
      }
    });

    socket.on('disconnect', () => set({ isConnected: false, onlineCount: 0 }));

    socket.on('chat:history', (messages) => set({ messages }));

    socket.on('chat:message', (message) => {
      set((s) => {
        const msgs = [...s.messages, message];
        if (msgs.length > 50) msgs.shift();
        return {
          messages: msgs,
          unreadCount: s.isOpen ? s.unreadCount : s.unreadCount + 1,
        };
      });
    });

    socket.on('chat:user_joined', ({ onlineCount }) => set({ onlineCount }));
    socket.on('chat:user_left', ({ onlineCount }) => set({ onlineCount }));

    return {
      messages: [],
      isOpen: false,
      isConnected: false,
      onlineCount: 0,
      inputText: '',
      unreadCount: 0,

      connect: () => {
        if (!socket.connected) socket.connect();
      },

      disconnect: () => {
        socket.disconnect();
        set({ messages: [], isConnected: false, onlineCount: 0, unreadCount: 0 });
      },

      sendMessage: () => {
        const trimmed = get().inputText.trim();
        if (!trimmed || !socket.connected) return;
        socket.emit('chat:message', { text: trimmed });
        set({ inputText: '' });
      },

      setInputText: (text) => set({ inputText: text }),

      togglePanel: () =>
        set((s) => ({
          isOpen: !s.isOpen,
          unreadCount: !s.isOpen ? 0 : s.unreadCount,
        })),
    };
  });

  storeCache.set(namespace, store as BoundChatStore);
  return store as BoundChatStore;
}
