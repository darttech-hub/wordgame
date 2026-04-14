import { createServer } from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { getDb } from './db.js';
import { SERVER } from '../shared/constants.js';
import { initChatSocket } from './chat/chat.socket.js';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '../shared/chat.types.js';

// DB 초기화 (스키마 마이그레이션 포함)
getDb();

const app = createApp();
const httpServer = createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
  httpServer,
  { cors: { origin: '*', methods: ['GET', 'POST'] } }
);

initChatSocket(io, {
  namespace: '/chat',
  maxMessages: 50,
  maxTextLength: 200,
});

httpServer.listen(SERVER.PORT, () => {
  console.log(`[server] http://localhost:${SERVER.PORT}`);
});
