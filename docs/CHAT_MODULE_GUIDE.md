# Chat Module 사용 설명서

Express + React + TypeScript 프로젝트에 실시간 전체 채팅을 추가하는 방법을 설명합니다.

---

## 목차

1. [의존 패키지](#1-의존-패키지)
2. [복사할 파일 목록](#2-복사할-파일-목록)
3. [서버 설정](#3-서버-설정)
4. [클라이언트 설정](#4-클라이언트-설정)
5. [플레이어 스토어 연동](#5-플레이어-스토어-연동)
6. [Vite 프록시 설정](#6-vite-프록시-설정)
7. [옵션 레퍼런스](#7-옵션-레퍼런스)
8. [여러 채팅방 운용](#8-여러-채팅방-운용)
9. [스토어 API 레퍼런스](#9-스토어-api-레퍼런스)
10. [동작 확인 체크리스트](#10-동작-확인-체크리스트)

---

## 1. 의존 패키지

```bash
npm install socket.io socket.io-client
```

| 패키지 | 버전 | 용도 |
|---|---|---|
| `socket.io` | ^4.8 | 서버 WebSocket |
| `socket.io-client` | ^4.8 | 클라이언트 WebSocket |

> 반드시 같은 메이저 버전을 사용해야 합니다.

기존에 필요한 패키지:

```bash
npm install zustand framer-motion uuid
npm install -D @types/uuid
```

---

## 2. 복사할 파일 목록

아래 7개 파일을 그대로 복사합니다. **파일 내부는 수정하지 않아도 됩니다.**

```
src/shared/chat.types.ts
src/server/chat/chat.socket.ts
src/client/lib/socket.ts
src/client/features/chat/createChatStore.ts
src/client/features/chat/index.ts
src/client/features/chat/components/ChatPanel.tsx
src/client/features/chat/components/ChatPanel.module.css
```

> 디렉토리 구조가 다르다면 import 경로만 맞춰 수정합니다.

---

## 3. 서버 설정

`app.listen()` 방식을 `createServer` + `socket.io` 방식으로 교체합니다.

### 변경 전

```typescript
// src/server/index.ts
import { createApp } from './app.js';

const app = createApp();
app.listen(3000, () => console.log('서버 실행'));
```

### 변경 후

```typescript
// src/server/index.ts
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { initChatSocket } from './chat/chat.socket.js';
import type {
  ServerToClientEvents,
  ClientToServerEvents,
  InterServerEvents,
  SocketData,
} from '../shared/chat.types.js';

const app = createApp();
const httpServer = createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
  httpServer,
  { cors: { origin: '*', methods: ['GET', 'POST'] } },
);

// 옵션 주입 — 이 3줄만 원하는 값으로 변경
initChatSocket(io, {
  namespace: '/chat',      // 소켓 네임스페이스 (기본값: '/chat')
  maxMessages: 50,         // 서버 인메모리 버퍼 크기 (기본값: 50)
  maxTextLength: 200,      // 메시지 최대 글자 수 (기본값: 200)
});

httpServer.listen(3000, () => console.log('서버 실행'));
```

---

## 4. 클라이언트 설정

### 4-1. 기본 인스턴스 생성 (`index.ts`)

`src/client/features/chat/index.ts`의 namespace를 서버와 일치시킵니다.

```typescript
// src/client/features/chat/index.ts
import { createChatStore } from './createChatStore.js';

export const useChatStore = createChatStore('/chat');  // 서버 namespace와 일치
```

### 4-2. Layout(최상위 컴포넌트)에 ChatPanel 추가

```typescript
// src/client/components/Layout.tsx
import { useEffect } from 'react';
import { ChatPanel } from '../features/chat/components/ChatPanel.js';
import { useChatStore } from '../features/chat/index.js';

export function Layout() {
  const playerName = /* 현재 로그인한 플레이어 이름 */;
  const { connect, disconnect } = useChatStore();

  // 로그인 상태에 따라 소켓 연결/해제
  useEffect(() => {
    if (playerName) connect();
    else disconnect();
  }, [playerName, connect, disconnect]);

  return (
    <div>
      {/* 기존 레이아웃 */}

      {/* ChatPanel은 항상 최하단에 배치 */}
      <ChatPanel
        namespace="/chat"         // 서버 namespace와 일치
        position="bottom-right"   // 'bottom-right' | 'bottom-left'
        title="채팅"              // 패널 헤더 타이틀
      />
    </div>
  );
}
```

---

## 5. 플레이어 스토어 연동

`createChatStore.ts`는 내부적으로 `usePlayerStore`를 참조해 소켓 연결 시 자동으로 `chat:join`을 전송합니다.

```typescript
// createChatStore.ts 내부 (참고용)
socket.on('connect', () => {
  const { playerId, playerName } = usePlayerStore.getState();
  if (playerId && playerName) {
    socket.emit('chat:join', { playerId, playerName });
  }
});
```

다른 프로젝트의 플레이어 스토어 구조가 다르다면 이 부분만 수정합니다.

```typescript
// 예: 다른 스토어 구조를 사용하는 경우
import { useAuthStore } from '../auth/store.js';  // 변경

socket.on('connect', () => {
  const { userId, username } = useAuthStore.getState();  // 변경
  if (userId && username) {
    socket.emit('chat:join', { playerId: userId, playerName: username });
  }
});
```

`chat:join` payload 형식은 `{ playerId: string, playerName: string }`으로 고정입니다.

---

## 6. Vite 프록시 설정

개발 서버에서 WebSocket 프록시를 추가합니다. `ws: true`가 반드시 필요합니다.

```typescript
// vite.config.ts
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': {        // 추가
        target: 'http://localhost:3000',
        ws: true,            // WebSocket 프록시 필수
        changeOrigin: false,
      },
    },
  },
});
```

---

## 7. 옵션 레퍼런스

### 서버 옵션 (`ChatOptions`)

| 옵션 | 타입 | 기본값 | 설명 |
|---|---|---|---|
| `namespace` | `string` | `'/chat'` | Socket.io 네임스페이스. 다른 소켓 통신과 충돌 방지 |
| `maxMessages` | `number` | `50` | 서버 인메모리 버퍼 최대 크기. 신규 접속자에게 전달되는 최근 메시지 수 |
| `maxTextLength` | `number` | `200` | 메시지 한 건의 최대 글자 수. 초과 시 서버에서 오류 반환 |

### ChatPanel Props

| Prop | 타입 | 기본값 | 설명 |
|---|---|---|---|
| `namespace` | `string` | `'/chat'` | 연결할 채팅 네임스페이스 |
| `position` | `'bottom-right' \| 'bottom-left'` | `'bottom-right'` | 화면 고정 위치 |
| `title` | `string` | `'채팅'` | 패널 헤더에 표시할 타이틀 |

---

## 8. 여러 채팅방 운용

같은 서버에서 네임스페이스를 다르게 지정해 독립적인 채팅방을 여러 개 운용할 수 있습니다.

### 서버

```typescript
// 글로벌 로비 채팅
initChatSocket(io, { namespace: '/chat', maxMessages: 50 });

// 게임별 채팅방
initChatSocket(io, { namespace: '/chat/game-a', maxMessages: 20 });
initChatSocket(io, { namespace: '/chat/game-b', maxMessages: 20 });
```

### 클라이언트

```typescript
// 각 namespace에 대한 스토어 인스턴스는 자동으로 캐싱됩니다
const useLobbyChatStore = createChatStore('/chat');
const useGameAChatStore = createChatStore('/chat/game-a');

// 각 채팅방 패널을 독립적으로 렌더링
<ChatPanel namespace="/chat"        position="bottom-right" title="로비 채팅" />
<ChatPanel namespace="/chat/game-a" position="bottom-left"  title="게임 채팅" />
```

---

## 9. 스토어 API 레퍼런스

`useChatStore()` 또는 `createChatStore(namespace)()`로 접근 가능한 상태와 액션입니다.

### 상태 (State)

| 필드 | 타입 | 설명 |
|---|---|---|
| `messages` | `ChatMessage[]` | 현재 채팅 메시지 목록 (최대 50건) |
| `isOpen` | `boolean` | 채팅 패널 열림 여부 |
| `isConnected` | `boolean` | 소켓 연결 상태 |
| `onlineCount` | `number` | 현재 온라인 접속자 수 |
| `inputText` | `string` | 입력창 텍스트 |
| `unreadCount` | `number` | 패널 닫힌 상태에서 수신된 미확인 메시지 수 |

### 액션 (Actions)

| 액션 | 설명 |
|---|---|
| `connect()` | 소켓 연결 시작. 이미 연결된 경우 무시 |
| `disconnect()` | 소켓 연결 해제 및 상태 초기화 |
| `sendMessage()` | `inputText`를 서버로 전송 후 입력창 초기화 |
| `setInputText(text)` | 입력창 텍스트 직접 변경 |
| `togglePanel()` | 패널 열기/닫기. 열 때 `unreadCount` 초기화 |

### ChatMessage 타입

```typescript
interface ChatMessage {
  id: string;          // 서버 생성 uuid
  playerId: string;    // 전송자 플레이어 ID
  playerName: string;  // 전송자 플레이어 이름
  text: string;        // 메시지 내용
  timestamp: string;   // ISO 8601 형식 (예: "2026-03-06T12:00:00.000Z")
}
```

---

## 10. 동작 확인 체크리스트

설치 후 아래 순서로 동작을 확인합니다.

- [ ] `npm run dev` 실행 후 서버 로그에 에러 없음
- [ ] 브라우저에서 화면 우하단에 채팅 버튼(말풍선) 표시 확인
- [ ] 로그인 후 버튼 클릭 → 패널 열림 확인
- [ ] 메시지 입력 후 Enter 또는 전송 버튼 → 패널에 메시지 표시 확인
- [ ] 브라우저 탭 2개를 열고 각각 다른 이름으로 로그인 후 메시지 전송 → 양쪽에서 실시간 수신 확인
- [ ] 패널 닫힌 상태에서 반대 탭에서 메시지 전송 → 빨간 배지에 미확인 수 증가 확인
- [ ] 패널 열기 → 빨간 배지 사라짐 확인
- [ ] 탭 하나 닫기 → 나머지 탭의 온라인 수 감소 확인
- [ ] 게임 페이지 이동 → 채팅 상태 유지 확인
- [ ] `npx tsc --noEmit` → 타입 에러 0개
