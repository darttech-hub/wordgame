# Word Scramble (스크램블) 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 뒤섞인 영단어 글자를 원래 단어로 복원하는 타이머 기반 게임.

**컨셉**:
- 서버가 랜덤 단어를 선택해 글자를 무작위로 섞어(shuffle) 클라이언트에 전달한다.
- 플레이어는 뒤섞인 글자를 보고 원래 단어를 입력한다.
- 제한 시간(60초) 안에 맞혀야 한다. 틀려도 재시도 가능(시간 소모).
- 힌트(글자 하나 공개) 기능을 제공하되, 사용 시 점수 페널티.

**플레이 흐름**:
1. 게임 시작 → 섞인 단어 + 타이머 시작
2. 단어 입력 → 맞으면 승리(소요 시간 기록), 틀리면 오류 표시 후 계속
3. 시간 초과 → 패배, 정답 공개

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 단어 길이 | 4~8글자 (기본: 5글자) |
| 제한 시간 | 60초 |
| 재시도 | 시간 내 무제한 |
| 힌트 | 최대 3회 (1회당 글자 1개 공개) |
| 승리 조건 | 제한 시간 내 정확한 단어 입력 |
| 패배 조건 | 제한 시간 초과 |
| 점수 계산 | `100 - (경과초 × 1) - (힌트사용 × 10)` (최소 0) |
| 타이머 | 클라이언트 측에서 카운트다운 (서버는 createdAt으로 검증) |

**Shuffle 규칙**:
- Fisher-Yates 알고리즘으로 섞되, 원래 단어와 동일한 결과가 나오면 재시도.
- 단일 글자 단어 불가.

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'scramble';

export interface ScrambleState {
  answer: string;       // 원래 단어 (비공개)
  scrambled: string;    // 섞인 단어 (공개)
  hints: string[];      // 지금까지 공개된 힌트 글자 [(index:letter), ...]
  hintCount: number;    // 사용한 힌트 수
  maxHints: number;     // 최대 힌트 횟수
  timeLimit: number;    // 제한 시간(초)
}

export interface ScrambleGuessResult {
  input: string;
  isCorrect: boolean;
  hints: string[];
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const SCRAMBLE = {
  TIME_LIMIT: 60,         // 초
  MAX_HINTS: 3,
  HINT_PENALTY: 10,       // 점수 차감
  TIME_PENALTY: 1,        // 초당 점수 차감
  BASE_SCORE: 100,
  MIN_WORD_LENGTH: 4,
  MAX_WORD_LENGTH: 8,
} as const;
```

### 3-2. 서비스 (`src/server/games/scramble/scramble.service.ts`)

```typescript
// 핵심 함수
function shuffleWord(word: string): string {
  // Fisher-Yates shuffle, 원본과 같으면 재시도
}

function calculateScore(createdAt: string, hintCount: number): number {
  const elapsed = Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
  const score = SCRAMBLE.BASE_SCORE
    - elapsed * SCRAMBLE.TIME_PENALTY
    - hintCount * SCRAMBLE.HINT_PENALTY;
  return Math.max(0, score);
}

export const scrambleService: GameModule = {
  gameType: 'scramble',

  createGame(options): GameSession {
    const word = pickRandomWord(options);  // 단어 목록에서 랜덤 선택
    return {
      id: randomUUID(),
      gameType: 'scramble',
      isActive: true, isWon: false, attempts: 0,
      state: {
        answer: word,
        scrambled: shuffleWord(word),
        hints: [],
        hintCount: 0,
        maxHints: SCRAMBLE.MAX_HINTS,
        timeLimit: SCRAMBLE.TIME_LIMIT,
      } as ScrambleState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as ScrambleState;
    // 시간 초과 검증
    const elapsed = (Date.now() - new Date(session.createdAt).getTime()) / 1000;
    if (elapsed > state.timeLimit) {
      session.isActive = false; session.isWon = false;
      throw new AppError('TIME_OVER', '시간이 초과되었습니다', 409);
    }
    const guess = input.trim().toUpperCase();
    const isCorrect = guess === state.answer;
    session.attempts++;
    if (isCorrect) {
      session.isActive = false; session.isWon = true;
    }
    return { attempt: session.attempts, input: guess, result: { isCorrect, hints: state.hints }, isCorrect, isGameOver: isCorrect };
  },

  getPublicView(session, guesses): Record<string, unknown> {
    const state = session.state as ScrambleState;
    return {
      id: session.id, gameType: 'scramble',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      scrambled: state.scrambled,
      wordLength: state.answer.length,
      hints: state.hints,
      hintCount: state.hintCount,
      maxHints: state.maxHints,
      timeLimit: state.timeLimit,
      createdAt: session.createdAt,
      ...(session.isActive ? {} : { answer: state.answer }),
    };
  },
};
```

### 3-3. 커스텀 라우터 (`src/server/games/scramble/scramble.router.ts`)

`createGameRouter` 기본 라우트 외에 힌트 전용 엔드포인트 추가:

```typescript
router.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', ...);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', ...);

  const state = session.state as ScrambleState;
  if (state.hintCount >= state.maxHints)
    throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 400);

  // 아직 공개되지 않은 인덱스 중 랜덤 하나 공개
  const revealed = new Set(state.hints.map(h => parseInt(h.split(':')[0])));
  const available = [...state.answer].map((_, i) => i).filter(i => !revealed.has(i));
  const idx = available[Math.floor(Math.random() * available.length)];
  state.hints.push(`${idx}:${state.answer[idx]}`);
  state.hintCount++;

  repository.save(session);
  res.json({ success: true, data: { hints: state.hints, hintCount: state.hintCount }, timestamp: now() });
}));
```

### 3-4. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/scramble/start` | 새 게임 시작 (body: `{ playerId? }`) |
| `POST` | `/api/scramble/:id/guess` | 단어 제출 (body: `{ input }`) |
| `POST` | `/api/scramble/:id/hint` | 힌트 요청 |
| `GET`  | `/api/scramble/:id` | 게임 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/scramble/store.ts`)

```typescript
interface ScrambleStore {
  game: ScrambleGame | null;
  currentInput: string;
  timeLeft: number;       // 클라이언트 카운트다운
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  requestHint: () => Promise<void>;
  tick: () => void;       // 매초 호출 (setInterval)
  setInput: (v: string) => void;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
ScramblePage
└── ScrambleGame
    ├── TimerBar           # 60초 카운트다운 진행 바 (framer-motion)
    ├── ScrambledWord      # 뒤섞인 글자 카드들 (애니메이션 등장)
    ├── HintRow            # 공개된 힌트 글자 표시 (위치 포함)
    ├── InputField         # 단어 입력창 + Submit 버튼
    ├── HintButton         # 힌트 버튼 (남은 횟수 표시)
    └── ResultOverlay      # 게임 종료 시 정답/점수 오버레이
```

### 4-3. UI/UX 핵심 요소

- **TimerBar**: `framer-motion` `animate={{ scaleX: timeLeft / 60 }}` — 빨간색으로 변하는 진행 바.
- **ScrambledWord**: 각 글자를 카드(tile)로 표현. 게임 시작 시 `staggerChildren` 애니메이션.
- **HintRow**: 힌트 공개 시 `AnimatePresence`로 글자가 페이드인.
- **ResultOverlay**: 승리 시 confetti 효과 (CSS keyframe or framer-motion), 패배 시 정답 공개.
- **키보드 입력**: 일반 `<input type="text">` 사용, Enter 키로 제출.

---

## 5. 단어 데이터 전략

**`src/server/games/scramble/words.ts`** 신규 파일:

```typescript
// 4~8글자 단어 중 스크램블에 적합한 단어 목록
// 기존 WORD_LIST(5글자)와 별도 관리
export const SCRAMBLE_WORDS: string[] = [
  // 4글자
  'BEAR', 'CAKE', 'DARK', 'EPIC', ...
  // 5글자 (기존 WORD_LIST 재활용 가능)
  'CRANE', 'LIGHT', 'BEACH', ...
  // 6글자
  'PLANET', 'FLOWER', 'GARDEN', ...
  // 7글자
  'DOLPHIN', 'KITCHEN', 'BLANKET', ...
  // 8글자
  'CALENDAR', 'BIRTHDAY', 'MOUNTAIN', ...
];
```

기존 `WORD_LIST` (580+ 단어)를 필터링해 5글자 단어를 재활용하고, 4/6/7/8글자 단어를 추가한다.

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'baseball' | 'wordle' | 'hangman' | 'scramble'` 추가.
- **`constants.ts`**: `SCRAMBLE` 상수 객체 추가.
- **`types.ts`**: `ScrambleState`, `ScrambleGuessResult` 인터페이스 추가.
- **DB 스키마**: 변경 없음 (state 컬럼이 JSON 문자열로 저장).
- **`routes.ts`**: `/api/scramble` 라우트 등록 추가.
- **`errors.ts`**: `TIME_OVER`, `NO_HINTS_LEFT` ErrorCode 추가.

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `scramble/words.ts` 단어 목록 작성
3. `scramble/scramble.service.ts` 구현 (shuffle, submitGuess, hint 로직)
4. `scramble/scramble.router.ts` 구현 (createGameRouter + 힌트 라우트)
5. `routes.ts`에 `/api/scramble` 등록

### Phase 2 — 프론트엔드
6. `api.ts`에 scramble API 함수 추가
7. `features/scramble/store.ts` 구현 (타이머 포함)
8. `components/ScrambledWord.tsx`, `TimerBar.tsx` 구현
9. `pages/ScramblePage.tsx` + `features/scramble/components/ScrambleGame.tsx` 구현
10. `App.tsx`에 `/scramble` 라우트 등록, `HomePage`에 게임 카드 추가

### Phase 3 — 테스트
11. 단위 테스트 (scramble.service.test.ts)
12. 통합 테스트 (scramble API)
13. E2E 테스트 (playwright)

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/scramble.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `createGame()` | scrambled ≠ answer, wordLength 올바름 |
| `shuffleWord()` | 글자 구성 동일, 원본과 다름 |
| `submitGuess()` — 정답 | isCorrect=true, isGameOver=true, session.isWon=true |
| `submitGuess()` — 오답 | isCorrect=false, isGameOver=false |
| `submitGuess()` — 시간 초과 | AppError(TIME_OVER) throw |
| 힌트 | hints 배열 길이 증가, 범위 내 인덱스 |
| 힌트 초과 | AppError(NO_HINTS_LEFT) throw |
| `calculateScore()` | 시간/힌트에 따른 점수 감소 검증 |

### 통합 테스트 (`tests/integration/scramble.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | scrambled, wordLength 반환 |
| `POST /:id/hint` | hints 업데이트, 3회 초과 시 400 |
| `POST /:id/guess` 정답 | isCorrect=true, 200 |
| `POST /:id/guess` 오답 | isCorrect=false, 200 |
| 이미 종료된 게임 guess | 409 |

### E2E 테스트 (`tests/e2e/scramble.spec.ts`)

```
1. /scramble 페이지 이동
2. "새 게임" 클릭 → 섞인 단어 표시 확인
3. 타이머 바 감소 확인
4. 힌트 버튼 클릭 → 힌트 표시 확인
5. 정답 입력 → 승리 메시지 확인
```
