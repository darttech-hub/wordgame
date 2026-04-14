export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: string;
}

export interface ChatOptions {
  namespace?: string;
  maxMessages?: number;
  maxTextLength?: number;
}

export interface ServerToClientEvents {
  'chat:history':     (messages: ChatMessage[]) => void;
  'chat:message':     (message: ChatMessage) => void;
  'chat:user_joined': (payload: { playerName: string; onlineCount: number }) => void;
  'chat:user_left':   (payload: { playerName: string; onlineCount: number }) => void;
  'chat:error':       (payload: { message: string }) => void;
}

export interface ClientToServerEvents {
  'chat:join':    (payload: { playerId: string; playerName: string }) => void;
  'chat:message': (payload: { text: string }) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  playerId: string;
  playerName: string;
}
