import { v4 as uuidv4 } from 'uuid';
import type { Server } from 'socket.io';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
  ChatMessage,
  ChatOptions,
} from '../../shared/chat.types.js';

type ChatServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

const DEFAULT_OPTIONS = {
  namespace: '/chat',
  maxMessages: 50,
  maxTextLength: 200,
} satisfies Required<ChatOptions>;

export function initChatSocket(io: ChatServer, options: ChatOptions = {}): void {
  const { namespace, maxMessages, maxTextLength } = { ...DEFAULT_OPTIONS, ...options };

  const messageBuffer: ChatMessage[] = [];
  const onlineUsers = new Map<string, { playerId: string; playerName: string }>();

  const nsp = io.of(namespace);

  nsp.on('connection', (socket) => {
    socket.on('chat:join', ({ playerId, playerName }) => {
      if (!playerId || typeof playerName !== 'string') {
        socket.emit('chat:error', { message: '잘못된 플레이어 정보입니다' });
        return;
      }
      const name = playerName.trim().slice(0, 20);
      if (name.length < 2) {
        socket.emit('chat:error', { message: '이름이 너무 짧습니다' });
        return;
      }
      socket.data.playerId = playerId;
      socket.data.playerName = name;
      onlineUsers.set(socket.id, { playerId, playerName: name });

      socket.emit('chat:history', [...messageBuffer]);
      nsp.emit('chat:user_joined', { playerName: name, onlineCount: onlineUsers.size });
    });

    socket.on('chat:message', ({ text }) => {
      const { playerId, playerName } = socket.data;
      if (!playerId || !playerName) {
        socket.emit('chat:error', { message: '먼저 채팅에 참여해주세요' });
        return;
      }
      const trimmed = text?.trim() ?? '';
      if (!trimmed) return;
      if (trimmed.length > maxTextLength) {
        socket.emit('chat:error', { message: `메시지는 ${maxTextLength}자 이하여야 합니다` });
        return;
      }
      const message: ChatMessage = {
        id: uuidv4(),
        playerId,
        playerName,
        text: trimmed,
        timestamp: new Date().toISOString(),
      };
      messageBuffer.push(message);
      if (messageBuffer.length > maxMessages) messageBuffer.shift();
      nsp.emit('chat:message', message);
    });

    socket.on('disconnect', () => {
      const user = onlineUsers.get(socket.id);
      if (!user) return;
      onlineUsers.delete(socket.id);
      socket.broadcast.emit('chat:user_left', {
        playerName: user.playerName,
        onlineCount: onlineUsers.size,
      });
    });
  });
}
