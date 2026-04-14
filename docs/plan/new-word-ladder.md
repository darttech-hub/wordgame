# Word Ladder 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 시작 단어에서 목표 단어까지 한 번에 한 글자씩 바꿔가며 이동하는 퍼즐 게임.

**컨셉**:
- 루이스 캐럴이 발명한 고전 퍼즐: 한 단계씩 한 글자만 변경해 목표 단어에 도달.
- 매 단계의 결과물은 유효한 영어 단어여야 한다.
- 최소 단계수(BFS로 계산된 최적 경로)가 목표이며, 더 적게 이동할수록 좋은 점수.
- 제한 시간 없음 — 천천히 생각하며 풀 수 있다.

**플레이 흐름**:
1. 서버가 (startWord, targetWord) 쌍 제시 (예: COLD → WARM)
2. 플레이어가 현재 단어에서 1글자 변경한 새 단어 입력 (예: COLD → CORD)
3. 유효한 단어이고 정확히 1글자만 바뀐 경우 허용
4. 목표 단어에 도달하면 승리 (사용한 단계 수 기록)
5. 최적 단계 수와 비교해 점수 평가

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 단어 길이 | 4~5글자 (고정, 시작과 목표가 같은 길이) |
| 변경 규칙 | 매 단계 정확히 1글자만 변경 |
| 단어 유효성 | 변경 결과는 단어 목록에 있는 유효한 단어 |
| 제한 시간 | 없음 |
| 승리 조건 | 목표 단어 도달 |
| 점수 | 사용한 단계 수 (적을수록 좋음) |
| 최적 단계 | BFS로 사전 계산된 최단 경로 길이 |
| 되돌리기 | 이전 단계로 되돌아가기 허용 (단계 수 증가) |

**특이 케이스**:
- 같은 단어를 두 번 방문하는 것은 허용 (단, 단계 수 증가).
- 시작과 목표 단어는 미리 연결 가능 여부 검증된 쌍만 사용 (BFS로 경로 존재 확인).
- 예시 경로: COLD → CORD → WORD → WARD → WARM (4단계)

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'connections' | 'wordladder';

export interface WordLadderState {
  startWord: string;          // 시작 단어
  targetWord: string;         // 목표 단어
  currentWord: string;        // 현재 단어
  steps: string[];            // 거쳐온 단어 이력 (startWord 포함)
  optimalSteps: number;       // BFS 계산된 최적 단계 수
}

export interface WordLadderGuessResult {
  word: string;
  stepsCount: number;         // 현재까지 사용한 단계 수
  isOptimal: boolean;         // 최적 단계 수와 같거나 적은지
  distanceToTarget: number;   // 현재 단어와 목표 단어의 다른 글자 수
  isSolved: boolean;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const WORDLADDER = {
  MIN_WORD_LENGTH: 4,
  MAX_WORD_LENGTH: 5,
} as const;
```

### 3-2. BFS 유틸리티 (`src/server/games/wordladder/bfs.ts`)

```typescript
// 두 단어가 1글자 차이인지 확인
function isOneStep(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
    if (diff > 1) return false;
  }
  return diff === 1;
}

// BFS로 최단 경로 길이 계산
function bfsDistance(start: string, target: string, wordSet: Set<string>): number {
  if (start === target) return 0;
  const queue: [string, number][] = [[start, 0]];
  const visited = new Set([start]);

  while (queue.length > 0) {
    const [word, dist] = queue.shift()!;
    for (const next of wordSet) {
      if (!visited.has(next) && isOneStep(word, next)) {
        if (next === target) return dist + 1;
        visited.add(next);
        queue.push([next, dist + 1]);
      }
    }
  }
  return -1; // 경로 없음
}
```

### 3-3. 서비스 (`src/server/games/wordladder/wordladder.service.ts`)

```typescript
export const wordLadderService: GameModule = {
  gameType: 'wordladder',

  createGame(): GameSession {
    const puzzle = PUZZLES[Math.floor(Math.random() * PUZZLES.length)];
    return {
      id: randomUUID(),
      gameType: 'wordladder',
      isActive: true, isWon: false, attempts: 0,
      state: {
        startWord: puzzle.start,
        targetWord: puzzle.target,
        currentWord: puzzle.start,
        steps: [puzzle.start],
        optimalSteps: puzzle.optimalSteps,
      } as WordLadderState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as WordLadderState;
    const word = input.trim().toUpperCase();

    // 검증
    if (!isOneStep(state.currentWord, word))
      throw new AppError('NOT_ONE_STEP', '정확히 1글자만 변경해야 합니다');
    if (!LADDER_WORD_SET.has(word))
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');

    state.steps.push(word);
    state.currentWord = word;
    session.attempts++;

    const isSolved = word === state.targetWord;
    const distanceToTarget = countDiff(word, state.targetWord);
    const stepsCount = state.steps.length - 1;
    const isOptimal = stepsCount <= state.optimalSteps;

    if (isSolved) { session.isActive = false; session.isWon = true; }

    return {
      attempt: session.attempts,
      input: word,
      result: { word, stepsCount, isOptimal, distanceToTarget, isSolved },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session, _guesses) {
    const state = session.state as WordLadderState;
    return {
      id: session.id, gameType: 'wordladder',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      startWord: state.startWord,
      targetWord: state.targetWord,
      currentWord: state.currentWord,
      steps: state.steps,
      stepsCount: state.steps.length - 1,
      optimalSteps: state.optimalSteps,
      distanceToTarget: countDiff(state.currentWord, state.targetWord),
    };
  },
};
```

### 3-4. 레포지토리 (`src/server/games/wordladder/wordladder.repository.ts`)

```typescript
import { GameRepository } from '../GameRepository.js';
export const wordLadderRepository = new GameRepository();
```

### 3-5. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/wordladder/start` | 새 게임 시작 (start/target 단어 쌍 제공) |
| `POST` | `/api/wordladder/:id/guess` | 다음 단어 제출 |
| `GET`  | `/api/wordladder/:id` | 현재 상태 + 경로 이력 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/wordladder/store.ts`)

```typescript
interface WordLadderStore {
  game: WordLadderGame | null;
  currentInput: string;
  isLoading: boolean;
  error: string | null;
  lastResult: WordLadderGuessResult | null;
  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  setInput: (v: string) => void;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
WordLadderPage
└── WordLadderGame
    ├── PuzzleHeader          # "COLD → WARM" 표시, 최적 단계 수 표시
    ├── LadderDisplay         # 단계별 단어 수직 나열
    │   ├── StartWord         # 시작 단어 (회색 배경)
    │   ├── StepWord × N      # 중간 단계 단어들
    │   │   └── DiffHighlight # 바뀐 글자 강조 색상
    │   └── TargetWord        # 목표 단어 (노란색 배경, 아직 미도달 시 점선)
    ├── StepCounter           # "3단계 / 최적: 4단계"
    ├── WordInput             # 다음 단어 입력 필드 + Submit
    ├── DistanceHint          # "목표까지 N글자 차이" 힌트
    └── ResultOverlay         # 승리 시 단계 수 + 평가 메시지
```

### 4-3. UI/UX 핵심 요소

- **LadderDisplay**: 단어들이 세로로 나열되고 사이에 화살표(↓) 표시.
  - 바뀐 글자를 노란색으로 강조 (`DiffHighlight`).
  - 새 단어 추가 시 `AnimatePresence` 슬라이드 인 애니메이션.
- **TargetWord**: 아직 도달하지 못한 경우 점선 테두리, 글자는 표시 (목표이므로 알고 있음).
- **StepCounter**: 최적 단계보다 많이 사용하면 주황색, 같거나 적으면 초록색.
- **WordInput**: 현재 단어와 1글자 차이인지 실시간 표시 (유효하지 않은 입력 시 빨간색 테두리).
- **ResultOverlay**: 클리어 시 총 단계 수 + "최적!", "Good!", "Try Again" 등 평가.

---

## 5. 단어 데이터 전략

**`src/server/games/wordladder/words.ts`** 신규 파일:
- 4~5글자 영어 단어 목록 (`LADDER_WORDS` 배열, `LADDER_WORD_SET` Set).
- 최소 3,000단어 이상 (BFS 경로가 충분히 연결되도록).
- 기존 5글자 WORD_LIST + 4글자 단어 추가.

**`src/server/games/wordladder/puzzles.ts`** 신규 파일:
- 미리 검증된 (start, target, optimalSteps) 쌍 목록.
- 각 퍼즐은 BFS로 경로 존재 및 최적 단계 수 사전 검증.
- 난이도별 분류: Easy(2~3단계), Medium(4~5단계), Hard(6단계 이상).
- 최소 50개 이상 퍼즐:
  ```typescript
  const PUZZLES = [
    { start: 'COLD', target: 'WARM', optimalSteps: 4 },
    { start: 'LOVE', target: 'HATE', optimalSteps: 3 },
    { start: 'LEAD', target: 'GOLD', optimalSteps: 4 },
    // ...
  ];
  ```

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'wordladder'` 추가.
- **`constants.ts`**: `WORDLADDER` 상수 추가.
- **`types.ts`**: `WordLadderState`, `WordLadderGuessResult` 추가.
- **`errors.ts`**: `NOT_ONE_STEP`(1글자 초과 변경), `NO_PATH`(경로 없음, 내부용) ErrorCode 추가.
- **`routes.ts`**: `/api/wordladder` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: `attempts` = 사용 단계 수 (낮을수록 좋음이므로 랭킹 정렬 시 ASC 고려).

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `wordladder/words.ts` 단어 목록 작성 (4~5글자 3,000+)
3. `wordladder/bfs.ts` — `isOneStep`, `bfsDistance`, `countDiff` 유틸리티
4. `wordladder/puzzles.ts` — 검증된 퍼즐 쌍 50개 이상
5. `wordladder/wordladder.service.ts` 구현
6. `wordladder/wordladder.repository.ts` — `new GameRepository()` 인스턴스 생성
7. `routes.ts`에 `/api/wordladder` 등록

### Phase 2 — 프론트엔드
7. `api.ts`에 `WordLadderGame` 인터페이스 + `api.wordladder` 객체 추가
8. `features/wordladder/store.ts` 구현
9. `components/LadderDisplay.tsx`, `DiffHighlight.tsx`, `StepCounter.tsx` 구현
10. `features/wordladder/components/WordLadderGame.tsx` 구현
11. `pages/WordLadderPage.tsx` + `WordLadderPage.module.css` + `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
12. 단위 테스트 (bfs 함수, service)
13. 통합 테스트 — 파일 상단에 `setDbPath(':memory:')` 먼저 호출 후 앱 import
14. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/wordladder.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `isOneStep()` | 1글자 차이 → true, 0글자/2글자 차이 → false |
| `bfsDistance()` | 알려진 퍼즐에서 정확한 최적 단계 수 반환 |
| `createGame()` | startWord, targetWord, optimalSteps 반환 |
| `submitGuess()` 유효한 단계 | stepsCount 증가, currentWord 업데이트 |
| `submitGuess()` 목표 도달 | isSolved=true, isGameOver=true |
| `submitGuess()` 1글자 초과 | AppError(NOT_ONE_STEP) |
| `submitGuess()` 유효하지 않은 단어 | AppError(INVALID_WORD) |
| `getPublicView()` | steps, distanceToTarget 올바르게 반환 |

### 통합 테스트 (`tests/integration/wordladder.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | startWord, targetWord, optimalSteps 반환 |
| `POST /:id/guess` 유효한 단계 | stepsCount=1, distanceToTarget 반환 |
| `POST /:id/guess` 목표 도달 | isSolved=true, isWon=true |
| `POST /:id/guess` 1글자 초과 | 400 NOT_ONE_STEP |
| `POST /:id/guess` 무효 단어 | 400 INVALID_WORD |
| `GET /:id` | steps 이력 반환 |

### E2E 테스트 (`tests/e2e/wordladder.spec.ts`)

```
1. /wordladder 이동 → 시작/목표 단어 표시 확인
2. 유효한 1글자 변경 단어 입력 → 사다리에 추가 확인
3. 바뀐 글자 강조 표시 확인
4. 잘못된 단어(2글자 변경) 입력 → 오류 메시지 확인
5. 목표 단어 도달 → 승리 오버레이 + 단계 수 표시 확인
```
