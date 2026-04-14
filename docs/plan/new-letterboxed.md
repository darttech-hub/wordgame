# Letterboxed 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 정사각형 4면에 배치된 12개 글자를 단어 체인으로 이어 모두 사용하는 퍼즐 게임.

**컨셉**:
- NYT Letterboxed 스타일: 정사각형 각 면(상/하/좌/우)에 3글자씩, 총 12글자 배치.
- 규칙: 같은 면의 글자를 연속해서 사용할 수 없다.
- 이전 단어의 마지막 글자로 다음 단어를 시작해야 한다 (끝말잇기 연결).
- 12개 글자를 모두 사용하면 승리. 단어 수가 적을수록 좋은 점수.
- 전략적 단어 선택이 핵심: 긴 단어 하나로 여러 글자를 소모하는 것이 유리.

**플레이 흐름**:
1. 서버가 4면 × 3글자 배치 제공 (큐레이션된 퍼즐에서 선택)
2. 플레이어가 첫 단어 입력 (어느 면의 어느 글자로도 시작 가능)
3. 이후 단어는 이전 단어의 마지막 글자로 시작해야 함
4. 단어 내 같은 면의 글자 연속 사용 불가
5. 12글자를 모두 포함하는 단어 체인 완성 시 승리
6. 막히면 단어 체인 초기화(reset) 후 재시도 가능

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 글자 배치 | 4면 × 3글자 = 12글자 (각 면: 상/하/좌/우) |
| 연속 제한 | 같은 면의 글자를 단어 내에서 연속 사용 불가 |
| 체인 연결 | 다음 단어는 이전 단어의 마지막 글자로 시작 |
| 글자 재사용 | 단어 내에서 같은 글자 여러 번 사용 가능 |
| 승리 조건 | 12개 글자 모두 사용 |
| 점수 | 사용한 단어 수 (적을수록 우수) |
| 제한 시간 | 없음 |
| 단어 최소 길이 | 3글자 이상 |
| Reset | 단어 체인 전체 초기화 가능 (글자 배치는 유지) |

**특이 케이스**:
- "같은 면 연속" 판정: 단어 내에서 i번째 글자와 (i+1)번째 글자가 같은 면이면 오류.
  예: 상면 = [A, B, C], "ABC" 단어 → A→B 연속(같은 면) → 오류.
- 단어 체인의 첫 단어는 어느 글자로도 시작 가능.
- 퍼즐의 12글자 중 일부만 사용된 단어도 유효 (전부 사용 안 해도 됨, 누적으로 채워가는 방식).
- 최적 해(2단어 또는 3단어로 완성)가 존재하도록 큐레이션된 퍼즐 사용.

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'connections' | 'wordladder' | 'boggle' | 'wordsearch' | 'cryptogram' | 'letterboxed';

export type LetterboxedSide = 'top' | 'bottom' | 'left' | 'right';

export interface LetterboxedState {
  sides: Record<LetterboxedSide, string[]>;  // 각 면의 3글자
  allLetters: string[];                       // 12글자 전체
  usedLetters: Set<string>;                   // 지금까지 사용된 글자들
  wordChain: string[];                        // 입력된 단어 체인
  remainingLetters: string[];                 // 아직 사용 안 된 글자들
  solved: boolean;
  letterSideMap: Record<string, LetterboxedSide>;  // 각 글자가 어느 면인지
}

export interface LetterboxedGuessResult {
  word: string;
  newLettersUsed: string[];    // 이 단어에서 새로 사용된 글자들
  remainingCount: number;      // 아직 남은 글자 수
  wordCount: number;           // 현재까지 사용한 단어 수
  isSolved: boolean;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const LETTERBOXED = {
  LETTERS_PER_SIDE: 3,
  TOTAL_SIDES: 4,
  TOTAL_LETTERS: 12,   // 4 × 3
  MIN_WORD_LENGTH: 3,
} as const;
```

### 3-2. 유효성 검증 로직 (`src/server/games/letterboxed/validator.ts`)

```typescript
// 단어가 letterboxed 규칙을 따르는지 검증
function validateWord(
  word: string,
  letterSideMap: Record<string, LetterboxedSide>,
  allLetters: string[],
  chain: string[],
): void {
  if (word.length < LETTERBOXED.MIN_WORD_LENGTH)
    throw new AppError('TOO_SHORT', `최소 ${LETTERBOXED.MIN_WORD_LENGTH}글자 이상 입력하세요`);

  // 모든 글자가 퍼즐 글자인지 확인
  for (const c of word) {
    if (!allLetters.includes(c))
      throw new AppError('INVALID_LETTERS', `'${c}'는 퍼즐에 없는 글자입니다`);
  }

  // 체인 연결: 이전 단어 마지막 글자 = 이번 단어 첫 글자
  if (chain.length > 0) {
    const prevWord = chain[chain.length - 1];
    const requiredStart = prevWord[prevWord.length - 1];
    if (word[0] !== requiredStart)
      throw new AppError('CHAIN_START_MISMATCH', `'${requiredStart}'로 시작해야 합니다`);
  }

  // 같은 면 연속 사용 금지
  for (let i = 0; i < word.length - 1; i++) {
    const sideA = letterSideMap[word[i]];
    const sideB = letterSideMap[word[i + 1]];
    if (sideA === sideB)
      throw new AppError('SAME_SIDE', `'${word[i]}'와 '${word[i + 1]}'은 같은 면에 있습니다`);
  }
}
```

### 3-3. 서비스 (`src/server/games/letterboxed/letterboxed.service.ts`)

```typescript
export const letterboxedService: GameModule = {
  gameType: 'letterboxed',

  createGame(): GameSession {
    const puzzle = PUZZLES[Math.floor(Math.random() * PUZZLES.length)];
    const sides = puzzle.sides;
    const allLetters = Object.values(sides).flat();
    const letterSideMap: Record<string, LetterboxedSide> = {};
    for (const [side, letters] of Object.entries(sides) as [LetterboxedSide, string[]][]) {
      letters.forEach(l => { letterSideMap[l] = side; });
    }

    return {
      id: randomUUID(),
      gameType: 'letterboxed',
      isActive: true, isWon: false, attempts: 0,
      state: {
        sides,
        allLetters,
        usedLetters: new Set<string>(),
        wordChain: [],
        remainingLetters: [...allLetters],
        solved: false,
        letterSideMap,
      } as LetterboxedState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as LetterboxedState;
    const word = input.trim().toUpperCase();

    // 유효성 검증
    validateWord(word, state.letterSideMap, state.allLetters, state.wordChain);
    if (!LETTERBOXED_WORD_SET.has(word))
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');

    // 새로 사용된 글자 계산
    const newLetters = [...word].filter(c => !state.usedLetters.has(c));
    newLetters.forEach(c => state.usedLetters.add(c));
    state.wordChain.push(word);
    state.remainingLetters = state.allLetters.filter(l => !state.usedLetters.has(l));
    session.attempts++;

    const isSolved = state.remainingLetters.length === 0;
    if (isSolved) {
      state.solved = true;
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input: word,
      result: {
        word,
        newLettersUsed: newLetters,
        remainingCount: state.remainingLetters.length,
        wordCount: state.wordChain.length,
        isSolved,
      } as LetterboxedGuessResult,
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session, _guesses) {
    const state = session.state as LetterboxedState;
    return {
      id: session.id, gameType: 'letterboxed',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      sides: state.sides,
      allLetters: state.allLetters,
      usedLetters: [...state.usedLetters],
      wordChain: state.wordChain,
      remainingLetters: state.remainingLetters,
      wordCount: state.wordChain.length,
      nextStartLetter: state.wordChain.length > 0
        ? state.wordChain[state.wordChain.length - 1].slice(-1)
        : null,
    };
  },
};
```

### 3-4. 레포지토리 (`src/server/games/letterboxed/letterboxed.repository.ts`)

```typescript
import { GameRepository } from '../GameRepository.js';
export const letterboxedRepository = new GameRepository();
```

### 3-5. 커스텀 라우터 (`src/server/games/letterboxed/letterboxed.router.ts`)

```typescript
// POST /:gameId/reset — 단어 체인 초기화 (글자 배치 유지)
router.post('/:gameId/reset', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as LetterboxedState;
  state.usedLetters = new Set<string>();
  state.wordChain = [];
  state.remainingLetters = [...state.allLetters];
  session.attempts = 0;
  repository.save(session);

  res.json({ success: true, data: {
    sides: state.sides,
    wordChain: [],
    remainingLetters: state.remainingLetters,
  }, timestamp: new Date().toISOString() });
}));
```

### 3-6. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/letterboxed/start` | 새 게임 시작 (4면 글자 배치 반환) |
| `POST` | `/api/letterboxed/:id/guess` | 단어 제출 |
| `POST` | `/api/letterboxed/:id/reset` | 단어 체인 초기화 |
| `GET`  | `/api/letterboxed/:id` | 현재 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/letterboxed/store.ts`)

```typescript
interface LetterboxedStore {
  game: LetterboxedGame | null;
  currentInput: string;
  isLoading: boolean;
  error: string | null;
  lastResult: LetterboxedGuessResult | null;
  startGame: () => Promise<void>;
  submitWord: () => Promise<void>;
  resetChain: () => Promise<void>;
  setInput: (v: string) => void;
  addLetter: (letter: string) => void;   // 글자 박스 클릭 시
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
LetterboxedPage
└── LetterboxedGame
    ├── LetterBox              # 정사각형 SVG, 4면에 글자 배치
    │   ├── TopSide            # 상면 3글자 (수평 배치)
    │   ├── BottomSide         # 하면 3글자 (수평 배치)
    │   ├── LeftSide           # 좌면 3글자 (수직 배치)
    │   └── RightSide          # 우면 3글자 (수직 배치)
    ├── UsedLetterTracker      # 12글자 사용 현황 (사용된 글자 강조)
    ├── CurrentWordDisplay     # 현재 입력 중인 단어 표시
    ├── WordInput              # 단어 입력 필드 + Submit
    ├── WordChainDisplay       # 입력된 단어 체인 목록
    │   └── ChainWord × N      # 각 단어 (화살표로 연결, 마지막 글자 강조)
    ├── ActionRow              # Reset / Submit 버튼
    └── ResultOverlay          # 클리어 시 단어 수 + 우수 평가
```

### 4-3. UI/UX 핵심 요소

- **LetterBox**: 정사각형 SVG 컴포넌트.
  ```
        [A] [B] [C]          ← 상면
       ┌─────────────┐
  [J]  │             │  [D]  ← 좌면/우면
  [K]  │             │  [E]
  [L]  │             │  [F]
       └─────────────┘
        [G] [H] [I]          ← 하면
  ```
  - 각 글자는 클릭 시 입력 칸에 추가됨.
  - 이미 사용된 글자: 초록색 배경.
  - 현재 입력 단어에 포함된 글자: 파란색 강조.
  - 다음 단어 시작 글자(이전 단어 마지막): 노란색 강조.

- **UsedLetterTracker**: 12개 글자를 작은 박스로 표시.
  - 사용된 글자: 초록색 채움, 미사용: 회색.
  - 진행 상황 직관적으로 파악 가능.

- **WordChainDisplay**: 단어들이 가로 또는 세로로 나열.
  - 단어 사이 화살표(→) 표시.
  - 이전 단어 마지막 글자 = 다음 단어 첫 글자를 같은 색상으로 강조.
  - 새 단어 추가 시 `AnimatePresence` 슬라이드 인.

- **Reset 버튼**: 경고 확인 후 체인 초기화 (단, 게임은 유지).
- **ResultOverlay**: 클리어 시 "🎉 N단어로 완성!" + 최적(2단어)이면 특별 메시지.

---

## 5. 단어 데이터 전략

**`src/server/games/letterboxed/words.ts`** 신규 파일:
- 3글자 이상 영어 단어 목록 (`LETTERBOXED_WORDS` 배열, `LETTERBOXED_WORD_SET` Set).
- 기존 단어 목록 + 추가 3~4글자, 6~10글자 단어.
- 최소 5,000단어 이상 권장.
- Letterboxed 특성상 긴 단어(7~10글자) 비율이 높을수록 게임 전략이 풍부해짐.

**`src/server/games/letterboxed/puzzles.ts`** 신규 파일:
- 미리 큐레이션된 4면 배치 퍼즐 목록.
- 각 퍼즐은 2~4단어로 완성 가능함을 사전 검증.
- 최소 20개 이상 퍼즐:
  ```typescript
  interface LetterboxedPuzzle {
    sides: {
      top: [string, string, string];
      bottom: [string, string, string];
      left: [string, string, string];
      right: [string, string, string];
    };
    solution?: string[];  // 예시 최적 해 (선택, 힌트용)
  }

  const PUZZLES: LetterboxedPuzzle[] = [
    {
      sides: { top: ['A', 'B', 'C'], bottom: ['D', 'E', 'F'], left: ['G', 'H', 'I'], right: ['J', 'K', 'L'] },
      solution: ['BACKFIELD', 'DEJECTED'],
    },
    // ...
  ];
  ```
- 퍼즐 검증 기준: 모든 12글자가 적어도 1개 유효 단어에서 사용 가능해야 함.

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'letterboxed'` 추가.
- **`constants.ts`**: `LETTERBOXED` 상수 추가.
- **`types.ts`**: `LetterboxedSide`, `LetterboxedState`, `LetterboxedGuessResult` 추가.
- **`errors.ts`**: `SAME_SIDE`(같은 면 연속 사용), `CHAIN_START_MISMATCH`(체인 연결 불일치) ErrorCode 추가.
- **`routes.ts`**: `/api/letterboxed` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: `attempts` = 사용한 단어 수 (적을수록 우수, 랭킹 정렬은 ASC 고려).

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `letterboxed/words.ts` 단어 목록 작성 (3글자 이상 5,000+)
3. `letterboxed/puzzles.ts` — 큐레이션된 퍼즐 20개 이상
4. `letterboxed/validator.ts` — `validateWord` 유효성 검증 로직
5. `letterboxed/letterboxed.service.ts` 구현
6. `letterboxed/letterboxed.repository.ts` — `new GameRepository()` 인스턴스 생성
7. `letterboxed/letterboxed.router.ts` 구현 (reset 엔드포인트 포함)
8. `routes.ts`에 `/api/letterboxed` 등록

### Phase 2 — 프론트엔드
8. `api.ts`에 `LetterboxedGame` 인터페이스 + `api.letterboxed` 객체 추가
9. `features/letterboxed/store.ts` 구현 (글자 클릭, 체인 관리)
10. `components/LetterBox.tsx` 구현 (SVG 정사각형, 4면 글자 배치)
11. `components/UsedLetterTracker.tsx`, `WordChainDisplay.tsx` 구현
12. `features/letterboxed/components/LetterboxedGame.tsx` 구현
13. `pages/LetterboxedPage.tsx` + `LetterboxedPage.module.css` + `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
14. 단위 테스트 (validator, service)
15. 통합 테스트 — 파일 상단에 `setDbPath(':memory:')` 먼저 호출 후 앱 import
16. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/letterboxed.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `createGame()` | sides 4면 각 3글자, wordChain=[], remainingLetters=12개 |
| `submitGuess()` 유효한 첫 단어 | wordChain에 추가, usedLetters 업데이트 |
| `submitGuess()` 체인 연결 | 이전 단어 마지막 글자로 시작 |
| `submitGuess()` 체인 불일치 | AppError(CHAIN_START_MISMATCH) |
| `submitGuess()` 같은 면 연속 | AppError(SAME_SIDE) |
| `submitGuess()` 퍼즐 외 글자 | AppError(INVALID_LETTERS) |
| `submitGuess()` 무효 단어 | AppError(INVALID_WORD) |
| `submitGuess()` 마지막 글자 사용 | isSolved=true, isWon=true |
| `reset` 엔드포인트 | wordChain=[], usedLetters 초기화 |
| `getPublicView()` | nextStartLetter 올바르게 반환 |

### 통합 테스트 (`tests/integration/letterboxed.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | sides, allLetters 12개, remainingLetters 반환 |
| `POST /:id/guess` 유효 단어 | newLettersUsed, remainingCount 반환 |
| `POST /:id/guess` 같은 면 연속 | 400 SAME_SIDE |
| `POST /:id/guess` 체인 불일치 | 400 CHAIN_START_MISMATCH |
| `POST /:id/reset` | wordChain=[], remainingLetters=12 |
| 모든 글자 사용 → 승리 | isSolved=true, isWon=true |

### E2E 테스트 (`tests/e2e/letterboxed.spec.ts`)

```
1. /letterboxed 이동 → 정사각형 박스 + 4면 글자 표시 확인
2. 글자 클릭으로 단어 입력 → CurrentWordDisplay 업데이트 확인
3. 유효한 단어 제출 → 사용된 글자 초록색 강조 + 체인에 추가 확인
4. 같은 면 연속 글자 사용 → 오류 메시지 확인
5. Reset 클릭 → 체인 초기화, 글자 배치 유지 확인
6. 모든 글자 사용 → 클리어 오버레이 + 사용 단어 수 표시 확인
```
