import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { ServerToClientEvents, ClientToServerEvents } from '../../shared/chat.types.js';

export type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const socketCache = new Map<string, ChatSocket>();

export function getChatSocket(namespace = '/chat'): ChatSocket {
  if (!socketCache.has(namespace)) {
    socketCache.set(namespace, io(namespace, { autoConnect: false }));
  }
  return socketCache.get(namespace)!;
}
