# Connections 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 16개 단어를 공통점을 가진 4개 그룹으로 분류하는 퍼즐 게임.

**컨셉**:
- NYT Connections 스타일: 16개 단어가 화면에 표시된다.
- 플레이어는 공통점이 있는 단어 4개를 선택해 그룹을 맞혀야 한다.
- 그룹마다 난이도가 다르며 색상(노란/초록/파란/보라)으로 구분된다.
- 오답 시 시도 기회(4회)가 차감되며, 4회 모두 소진하면 패배.
- 4개 그룹을 모두 맞히면 승리.

**플레이 흐름**:
1. 서버가 16개 단어를 섞어 제공
2. 플레이어가 4개 단어 선택 → 제출
3. 정답이면 해당 그룹이 제거되고 카테고리명이 공개됨
4. 오답이면 남은 시도 횟수 차감
5. 4개 그룹 모두 맞히면 승리 / 시도 소진 시 패배

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 단어 수 | 16개 (4개 그룹 × 4개 단어) |
| 선택 수 | 정확히 4개 선택 후 제출 |
| 최대 시도 | 4회 (오답 기준) |
| 그룹 색상 | Yellow(쉬움) / Green / Blue / Purple(어려움) |
| 승리 조건 | 4개 그룹 모두 정답 |
| 패배 조건 | 4회 오답 소진 |
| 힌트 | 없음 |
| "One Away" | 4개 중 3개가 같은 그룹이면 힌트 메시지 표시 |

**특이 케이스**:
- "One Away": 선택한 4개 중 정확히 3개가 한 그룹이면 "하나가 틀렸습니다" 피드백 제공.
- 이미 맞힌 그룹의 단어는 선택 불가.
- 단어 목록은 매 게임 랜덤 섞기(shuffle).

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'connections';

export interface ConnectionsGroup {
  category: string;      // 카테고리 설명 (예: "Types of Cloud")
  words: string[];       // 4개 단어
  color: 'yellow' | 'green' | 'blue' | 'purple';
  solved: boolean;
}

export interface ConnectionsState {
  groups: ConnectionsGroup[];          // 4개 그룹 (정답 데이터, 서버만 보유)
  shuffledWords: string[];             // 섞인 16개 단어 (클라이언트 표시용)
  attemptsLeft: number;                // 남은 시도 횟수 (초기 4)
  solvedGroups: string[];              // 맞힌 그룹의 category 목록
}

export interface ConnectionsGuessResult {
  correct: boolean;
  category?: string;                   // 정답 시 카테고리명
  color?: 'yellow' | 'green' | 'blue' | 'purple';
  oneAway: boolean;                    // 3개가 같은 그룹인 경우
  attemptsLeft: number;
  solvedGroups: string[];
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const CONNECTIONS = {
  WORDS_PER_GROUP: 4,
  GROUP_COUNT: 4,
  MAX_ATTEMPTS: 4,
  COLORS: ['yellow', 'green', 'blue', 'purple'] as const,
} as const;
```

### 3-2. 서비스 (`src/server/games/connections/connections.service.ts`)

```typescript
export const connectionsService: GameModule = {
  gameType: 'connections',

  createGame(): GameSession {
    const puzzle = PUZZLES[Math.floor(Math.random() * PUZZLES.length)];
    const allWords = puzzle.groups.flatMap(g => g.words);
    const shuffledWords = shuffle([...allWords]);

    return {
      id: randomUUID(),
      gameType: 'connections',
      isActive: true, isWon: false, attempts: 0,
      state: {
        groups: puzzle.groups.map(g => ({ ...g, solved: false })),
        shuffledWords,
        attemptsLeft: CONNECTIONS.MAX_ATTEMPTS,
        solvedGroups: [],
      } as ConnectionsState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as ConnectionsState;
    const selected = input.split(',').map(w => w.trim().toUpperCase());

    // 검증
    if (selected.length !== CONNECTIONS.WORDS_PER_GROUP)
      throw new AppError('WRONG_COUNT', `정확히 ${CONNECTIONS.WORDS_PER_GROUP}개를 선택해야 합니다`);
    const alreadySolvedWords = state.groups
      .filter(g => g.solved)
      .flatMap(g => g.words);
    if (selected.some(w => alreadySolvedWords.includes(w)))
      throw new AppError('ALREADY_SOLVED', '이미 맞힌 그룹의 단어가 포함되어 있습니다');

    // 정답 확인
    const matchedGroup = state.groups.find(
      g => !g.solved && selected.every(w => g.words.includes(w)) && g.words.every(w => selected.includes(w))
    );

    // "One Away" 확인
    const oneAway = !matchedGroup && state.groups.some(g =>
      !g.solved && selected.filter(w => g.words.includes(w)).length === 3
    );

    if (matchedGroup) {
      matchedGroup.solved = true;
      state.solvedGroups.push(matchedGroup.category);
      session.attempts++;
      const isGameOver = state.solvedGroups.length === CONNECTIONS.GROUP_COUNT;
      if (isGameOver) { session.isActive = false; session.isWon = true; }

      return {
        attempt: session.attempts,
        input,
        result: { correct: true, category: matchedGroup.category, color: matchedGroup.color,
                  oneAway: false, attemptsLeft: state.attemptsLeft, solvedGroups: state.solvedGroups },
        isCorrect: true,
        isGameOver,
      };
    } else {
      state.attemptsLeft--;
      session.attempts++;
      if (state.attemptsLeft <= 0) { session.isActive = false; session.isWon = false; }

      return {
        attempt: session.attempts,
        input,
        result: { correct: false, oneAway, attemptsLeft: state.attemptsLeft, solvedGroups: state.solvedGroups },
        isCorrect: false,
        isGameOver: state.attemptsLeft <= 0,
      };
    }
  },

  getPublicView(session, _guesses) {
    const state = session.state as ConnectionsState;
    const solvedGroupDetails = state.groups.filter(g => g.solved).map(g => ({
      category: g.category, words: g.words, color: g.color,
    }));
    return {
      id: session.id, gameType: 'connections',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      shuffledWords: state.shuffledWords,
      attemptsLeft: state.attemptsLeft,
      solvedGroups: state.solvedGroups,
      solvedGroupDetails,
      // 게임 종료 시 모든 그룹 공개
      allGroups: !session.isActive ? state.groups.map(g => ({ category: g.category, words: g.words, color: g.color })) : undefined,
    };
  },
};
```

### 3-3. 레포지토리 (`src/server/games/connections/connections.repository.ts`)

```typescript
import { GameRepository } from '../GameRepository.js';
export const connectionsRepository = new GameRepository();
```

### 3-4. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/connections/start` | 새 게임 시작 (16개 섞인 단어 반환) |
| `POST` | `/api/connections/:id/guess` | 4개 단어 제출 (쉼표 구분) |
| `GET`  | `/api/connections/:id` | 현재 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/connections/store.ts`)

```typescript
interface ConnectionsStore {
  game: ConnectionsGame | null;
  selectedWords: string[];             // 현재 선택된 단어 (최대 4개)
  lastResult: ConnectionsGuessResult | null;
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  toggleWord: (word: string) => void;  // 단어 선택/해제
  submitGuess: () => Promise<void>;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
ConnectionsPage
└── ConnectionsGame
    ├── MistakeCounter          # 하트 4개 (오답 시 하나씩 소진)
    ├── SolvedGroups            # 맞힌 그룹들 (색상 배너로 표시)
    │   └── GroupBanner × N    # 카테고리명 + 단어들
    ├── WordGrid                # 남은 단어들 4×N 격자
    │   └── WordCard × M       # 선택 시 강조, 이미 맞힌 단어 제외
    ├── ActionRow               # Deselect All / Shuffle / Submit 버튼
    ├── FeedbackMessage         # "One Away!", "Wrong" 등 피드백
    └── ResultOverlay           # 게임 종료 시 전체 결과 표시
```

### 4-3. UI/UX 핵심 요소

- **WordCard**: 선택 시 배경색 강조 (파란색 테두리), 이미 맞힌 그룹 제외되어 격자 위쪽으로 정렬.
- **GroupBanner**: 정답 시 슬라이드 업 애니메이션 (`framer-motion` `AnimatePresence`), 그룹 색상 배경.
  - Yellow: `#F9DF6D`, Green: `#A0C35A`, Blue: `#B0C4EF`, Purple: `#BA81C5`
- **MistakeCounter**: 하트(♥) 4개, 오답 시 하나가 회색으로 변하는 애니메이션.
- **OneAway 피드백**: "하나 빠졌습니다!" 메시지가 잠깐 표시된 후 사라짐 (`AnimatePresence`).
- **Submit 버튼**: 4개 선택 전까지 비활성화.
- **Shuffle**: 남은 단어들을 시각적으로 재배치 (힌트 없음, 단순 UI 기능).

---

## 5. 단어 데이터 전략

**`src/server/games/connections/puzzles.ts`** 신규 파일:
- 30개 이상 큐레이션된 퍼즐 하드코딩.
- 각 퍼즐 구조:
  ```typescript
  interface ConnectionsPuzzle {
    id: number;
    groups: {
      category: string;
      words: string[];  // 정확히 4개
      color: 'yellow' | 'green' | 'blue' | 'purple';
    }[];
  }
  ```
- 예시 퍼즐:
  ```typescript
  {
    id: 1,
    groups: [
      { category: "Types of Cloud", words: ["CIRRUS", "CUMULUS", "STRATUS", "NIMBUS"], color: "yellow" },
      { category: "Dog Breeds", words: ["POODLE", "BEAGLE", "BOXER", "HUSKY"], color: "green" },
      { category: "___ Ball", words: ["FIRE", "BASKET", "BASE", "SNOW"], color: "blue" },
      { category: "Shades of Red", words: ["CRIMSON", "SCARLET", "RUBY", "MAROON"], color: "purple" },
    ]
  }
  ```
- 난이도 분포: Yellow(즉시 알 수 있는 것) → Purple(트릭/의외의 연결).

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'connections'` 추가.
- **`constants.ts`**: `CONNECTIONS` 상수 추가.
- **`types.ts`**: `ConnectionsGroup`, `ConnectionsState`, `ConnectionsGuessResult` 추가.
- **`errors.ts`**: `WRONG_COUNT`(4개 아닌 경우), `ALREADY_SOLVED`(이미 맞힌 그룹 단어) ErrorCode 추가.
- **`routes.ts`**: `/api/connections` 등록.
- **DB 스키마**: 변경 없음 (game_type CHECK 제약 없음).
- **랭킹**: `attempts` = 총 추측 횟수, `isWon`으로 클리어 여부 구분.

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `connections/puzzles.ts` — 30개 이상 퍼즐 작성
3. `connections/connections.service.ts` 구현 (shuffle, oneAway 로직 포함)
4. `connections/connections.repository.ts` — `new GameRepository()` 인스턴스 생성
5. `routes.ts`에 `/api/connections` 등록

### Phase 2 — 프론트엔드
5. `api.ts`에 `ConnectionsGame` 인터페이스 + `api.connections` 객체 추가
6. `features/connections/store.ts` 구현 (toggleWord, submitGuess)
7. `components/WordCard.tsx`, `GroupBanner.tsx`, `MistakeCounter.tsx` 구현
8. `features/connections/components/ConnectionsGame.tsx` 구현
9. `pages/ConnectionsPage.tsx` + `ConnectionsPage.module.css` + `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
10. 단위 테스트 (service: createGame, submitGuess, oneAway 로직)
11. 통합 테스트 — 파일 상단에 `setDbPath(':memory:')` 먼저 호출 후 앱 import
12. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/connections.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `createGame()` | shuffledWords 16개, attemptsLeft=4, solvedGroups=[] |
| `submitGuess()` 정답 | correct=true, category 반환, solvedGroups 업데이트 |
| `submitGuess()` 오답 | correct=false, attemptsLeft 감소 |
| `submitGuess()` One Away | oneAway=true 반환 |
| `submitGuess()` 4개 아닌 경우 | AppError(WRONG_COUNT) |
| `submitGuess()` 이미 맞힌 단어 | AppError(ALREADY_SOLVED) |
| `submitGuess()` 4회 오답 | isActive=false, isWon=false |
| `submitGuess()` 4그룹 모두 정답 | isActive=false, isWon=true |

### 통합 테스트 (`tests/integration/connections.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | shuffledWords 16개, attemptsLeft=4 반환 |
| `POST /:id/guess` 정답 | correct=true, category, color 반환 |
| `POST /:id/guess` 오답 | correct=false, attemptsLeft 감소 |
| `POST /:id/guess` One Away | oneAway=true |
| `POST /:id/guess` 3개 선택 | 400 WRONG_COUNT |
| `GET /:id` | shuffledWords, solvedGroupDetails 반환 |

### E2E 테스트 (`tests/e2e/connections.spec.ts`)

```
1. /connections 이동 → 16개 단어 격자 표시 확인
2. 4개 단어 클릭 → Submit 버튼 활성화 확인
3. 정답 그룹 제출 → 그룹 배너 슬라이드 업 애니메이션 확인
4. 오답 제출 → 하트 감소 확인
5. "One Away" 시나리오 → 피드백 메시지 확인
6. 4그룹 모두 완성 → 승리 오버레이 표시 확인
```
