# Mini Crossword (미니 크로스워드) 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 5×5 격자에 주어진 힌트(가로/세로)를 보고 단어를 채워 완성하는 미니 십자말풀이.

**컨셉**:
- 5×5 격자, 가로(Across) 단어 + 세로(Down) 단어.
- 각 단어에는 번호와 힌트(클루)가 제공된다.
- 플레이어는 힌트를 보고 격자에 글자를 채워 넣는다.
- 모든 칸이 올바르게 채워지면 승리.
- 제한 시간 없음(취미형 게임), 체크/힌트 기능 제공.

**플레이 흐름**:
1. 게임 시작 → 5×5 격자 + 번호 붙은 힌트 목록 표시
2. 클루 선택 → 해당 단어 칸 강조
3. 글자 입력 (셀 단위 또는 단어 단위)
4. 체크 버튼 → 틀린 칸 표시
5. 모든 칸 정답 → 완성 축하

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 격자 크기 | 5×5 (25칸) |
| 검정 칸(블로킹) | 격자 내 일부 칸은 입력 불가 (퍼즐 구조) |
| 단어 방향 | 가로(Across) + 세로(Down) |
| 최소 단어 길이 | 3글자 이상 |
| 힌트 | 단어별 영어 클루(정의/연상) |
| 제한 시간 | 없음 |
| 체크 기능 | 요청 시 틀린 칸 표시 (페널티 없음 또는 횟수 제한) |
| 힌트 기능 | 단어당 1칸 자동 입력 (최대 3회) |
| 승리 조건 | 모든 빈칸에 정답 입력 |
| 패배 조건 | 없음 (무한 시도) |

**격자 표현**:
```
5×5 예시:
  1   2   3   4   5
[ C][ R][ A][ N][ E]   ← 1-Across: Bird known for dancing (5)
[ R][■][ P][ ■][ A]
[ A][ P][ P][ L][ E]   ← 3-Across: Red or green fruit (5)
[ B][ ■][ L][ ■][ G]
[ ■][ ■][ E][ ■][ ■]
```
`■` = 블랙 칸 (입력 불가)

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'scramble' | 'spellingbee' | 'wordchain' | 'crossword';

export interface CrosswordCell {
  row: number;
  col: number;
  answer: string;     // 정답 글자
  isBlocked: boolean; // 블랙 칸 여부
  number?: number;    // 단어 시작 번호 (선택적)
}

export interface CrosswordClue {
  number: number;
  direction: 'across' | 'down';
  clue: string;       // 힌트 텍스트
  startRow: number;
  startCol: number;
  length: number;
  answer: string;     // 정답 단어 (비공개)
}

export interface CrosswordState {
  grid: CrosswordCell[][];  // 5×5 격자 (정답 포함, 비공개)
  clues: CrosswordClue[];   // 모든 클루 목록
  filledGrid: (string | null)[][];  // 플레이어가 채운 현재 상태
  solvedClues: number[];    // 완성된 클루 번호 목록
  checkCount: number;       // 체크 사용 횟수
  hintCount: number;        // 힌트 사용 횟수
  maxHints: number;
}

export interface CrosswordGuessResult {
  row: number;
  col: number;
  letter: string;
  isCorrect: boolean | null;  // null = 체크 안 함
  solvedClues: number[];
  isComplete: boolean;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const CROSSWORD = {
  GRID_SIZE: 5,
  MAX_HINTS: 3,
} as const;
```

### 3-2. 퍼즐 정의 (`src/server/games/crossword/puzzles.ts`)

미리 제작된 퍼즐 목록. 각 퍼즐은 `CrosswordPuzzle` 타입:

```typescript
interface CrosswordPuzzle {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard';
  grid: string[][];      // 5×5, '#' = blocked, 'A'-'Z' = answer letter
  clues: {
    across: Array<{ number: number; clue: string; row: number; col: number }>;
    down:   Array<{ number: number; clue: string; row: number; col: number }>;
  };
}

// 예시 퍼즐 (10~30개 하드코딩으로 시작)
export const PUZZLES: CrosswordPuzzle[] = [
  {
    id: 'puzzle-001',
    difficulty: 'easy',
    grid: [
      ['C','R','A','N','E'],
      ['R','#','P','#','A'],
      ['A','P','P','L','E'],
      ['B','#','L','#','G'],
      ['#','#','E','#','#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Tall wading bird', row: 0, col: 0 },
        { number: 3, clue: 'Red or green fruit', row: 2, col: 0 },
      ],
      down: [
        { number: 1, clue: 'Grabbed', row: 0, col: 0 },
        { number: 2, clue: 'Apply', row: 0, col: 2 },
        { number: 4, clue: 'Young, tender', row: 0, col: 4 },
      ],
    },
  },
  // ... 추가 퍼즐
];
```

### 3-3. 서비스 (`src/server/games/crossword/crossword.service.ts`)

`submitGuess`는 셀 단위 입력을 처리:

```typescript
// input 형식: "row,col,letter" (예: "0,2,A") 또는 "check" 또는 "hint,clueNumber"
export const crosswordService: GameModule = {
  gameType: 'crossword',

  createGame(options): GameSession {
    const puzzle = pickPuzzle(options?.difficulty as string);
    const grid = buildCrosswordGrid(puzzle);
    const clues = buildClues(puzzle);
    const filledGrid = Array.from({ length: 5 }, () => Array(5).fill(null));

    return {
      id: randomUUID(), gameType: 'crossword',
      isActive: true, isWon: false, attempts: 0,
      state: { grid, clues, filledGrid, solvedClues: [], checkCount: 0, hintCount: 0, maxHints: CROSSWORD.MAX_HINTS } as CrosswordState,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as CrosswordState;
    const [row, col, letter] = parseInput(input);  // "2,3,A" → [2, 3, 'A']

    const cell = state.grid[row][col];
    if (cell.isBlocked) throw new AppError('INVALID_CELL', '입력 불가 칸입니다');

    state.filledGrid[row][col] = letter.toUpperCase();
    session.attempts++;

    // 완성된 클루 계산
    state.solvedClues = computeSolvedClues(state);
    const isComplete = checkComplete(state);

    if (isComplete) {
      session.isActive = false; session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input,
      result: { row, col, letter, isCorrect: null, solvedClues: state.solvedClues, isComplete },
      isCorrect: isComplete,
      isGameOver: isComplete,
    };
  },

  getPublicView(session, guesses): Record<string, unknown> {
    const state = session.state as CrosswordState;
    return {
      id: session.id, gameType: 'crossword',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      gridSize: CROSSWORD.GRID_SIZE,
      // 격자 공개 정보 (blocked 여부 + number만, 정답 제외)
      gridMeta: state.grid.map(row => row.map(cell => ({
        isBlocked: cell.isBlocked, number: cell.number ?? null,
      }))),
      filledGrid: state.filledGrid,
      clues: state.clues.map(c => ({ number: c.number, direction: c.direction, clue: c.clue, length: c.length, startRow: c.startRow, startCol: c.startCol })),
      solvedClues: state.solvedClues,
      hintCount: state.hintCount,
      maxHints: state.maxHints,
      checkCount: state.checkCount,
      createdAt: session.createdAt,
    };
  },
};
```

### 3-4. 커스텀 라우터 (`src/server/games/crossword/crossword.router.ts`)

기본 라우트 외에 체크/힌트 전용 엔드포인트:

```typescript
// POST /:gameId/check — 현재 입력 상태 검증 (틀린 칸 표시)
router.post('/:gameId/check', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  const state = session.state as CrosswordState;
  state.checkCount++;

  const errors: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const filled = state.filledGrid[r][c];
      const answer = state.grid[r][c].answer;
      if (!state.grid[r][c].isBlocked && filled && filled !== answer) {
        errors.push({ row: r, col: c });
      }
    }
  }

  repository.save(session);
  res.json({ success: true, data: { errors, checkCount: state.checkCount }, timestamp: now() });
}));

// POST /:gameId/hint — 특정 클루의 첫 빈 칸 공개
router.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  const { clueNumber, direction } = req.body as { clueNumber: number; direction: 'across' | 'down' };
  const state = session.state as CrosswordState;

  if (state.hintCount >= state.maxHints)
    throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 400);

  const clue = state.clues.find(c => c.number === clueNumber && c.direction === direction);
  if (!clue) throw new AppError('INVALID_CLUE', '유효하지 않은 클루입니다', 400);

  // 해당 클루의 첫 빈 칸 찾아서 정답 채우기
  const revealed = revealFirstEmpty(state, clue);
  state.hintCount++;
  state.solvedClues = computeSolvedClues(state);
  repository.save(session);

  res.json({ success: true, data: { revealed, hintCount: state.hintCount, solvedClues: state.solvedClues }, timestamp: now() });
}));
```

### 3-5. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/crossword/start` | 새 게임 시작 (body: `{ playerId?, difficulty? }`) |
| `POST` | `/api/crossword/:id/guess` | 셀 입력 (body: `{ input: "row,col,letter" }`) |
| `POST` | `/api/crossword/:id/check` | 현재 입력 검증 |
| `POST` | `/api/crossword/:id/hint` | 힌트 요청 (body: `{ clueNumber, direction }`) |
| `GET`  | `/api/crossword/:id` | 게임 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/crossword/store.ts`)

```typescript
interface CrosswordStore {
  game: CrosswordGame | null;
  selectedCell: { row: number; col: number } | null;
  selectedClue: { number: number; direction: 'across' | 'down' } | null;
  errors: Array<{ row: number; col: number }>;
  isLoading: boolean;
  error: string | null;
  startGame: (difficulty?: string) => Promise<void>;
  selectCell: (row: number, col: number) => void;
  inputLetter: (letter: string) => Promise<void>;
  deleteLetter: () => Promise<void>;
  checkAnswers: () => Promise<void>;
  requestHint: (clueNumber: number, direction: 'across' | 'down') => Promise<void>;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
CrosswordPage
└── CrosswordGame
    ├── DifficultySelector   # Easy / Medium / Hard 선택
    ├── CrosswordGrid        # 5×5 격자
    │   └── GridCell × 25   # 각 셀 (blocked/selected/filled/error 상태)
    ├── CluePanel            # 가로/세로 클루 목록
    │   ├── AcrossClues      # 가로 클루 목록
    │   └── DownClues        # 세로 클루 목록
    ├── ActionBar            # Check / Hint 버튼 + 사용 횟수
    └── CompletionOverlay    # 완성 시 축하 오버레이
```

### 4-3. UI/UX 핵심 요소

- **CrosswordGrid**: CSS Grid 5×5 레이아웃.
  - 블랙 칸: 검정 배경, 클릭 불가.
  - 선택된 단어 방향: 파란색 하이라이트.
  - 선택된 셀: 진한 파란색.
  - 오류 칸(체크 후): 빨간색 테두리.
  - 완성된 클루 칸: 연한 초록색.
- **키보드 입력**: 물리 키보드 + 화면 키보드 지원.
  - 글자 입력 → 다음 빈 칸으로 자동 이동.
  - Backspace → 이전 칸으로 이동.
  - Tab / Shift+Tab → 다음/이전 클루로 이동.
- **CluePanel**: 선택된 클루 강조. 클루 클릭 시 해당 셀로 포커스 이동.
- **Check 애니메이션**: `framer-motion` — 오류 칸 shake 효과.
- **CompletionOverlay**: 완성 시 전체 격자가 green glow 후 confetti.
- **셀 번호**: 단어 시작 셀 상단 좌측에 작은 숫자 표시.

---

## 5. 단어 데이터 전략

**퍼즐 제작 접근법**:

### 옵션 A: 수동 큐레이션 (권장 - 초기 구현)
- 10~30개의 퍼즐을 `puzzles.ts`에 하드코딩.
- 퍼즐 품질 보장(단어 균형, 클루 적절성).
- 초기 구현 부담이 낮고 사용자 경험이 안정적.
- `data/crossword-puzzles.json` 파일로 외부화 가능.

### 옵션 B: 자동 생성 (향후 확장)
- 단어 목록과 격자 생성 알고리즘(백트래킹)으로 퍼즐 동적 생성.
- 구현 복잡도 높음, Phase 1에서는 비권장.
- 생성 후 검증(연결성, 클루 자동 생성)이 별도 필요.

**초기 구현**: 옵션 A (수동 제작 20개 퍼즐)로 시작.

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'crossword'` 추가.
- **`constants.ts`**: `CROSSWORD` 상수 추가.
- **`types.ts`**: `CrosswordCell`, `CrosswordClue`, `CrosswordState`, `CrosswordGuessResult` 추가.
- **`errors.ts`**: `INVALID_CELL`, `INVALID_CLUE`, `NO_HINTS_LEFT` ErrorCode 추가.
- **`routes.ts`**: `/api/crossword` 등록.
- **DB 스키마**: 변경 없음 (state JSON 저장).

**주의**: `CrosswordState.grid`는 정답을 포함하므로 `getPublicView`에서 반드시 제거해야 함. `gridMeta` (블랙 칸 여부 + 번호만) 공개.

---

## 7. 구현 단계

### Phase 1 — 퍼즐 데이터 준비
1. 5×5 퍼즐 20개 수동 제작 (`crossword/puzzles.ts`)
2. 퍼즐 유효성 검증 스크립트 (`scripts/validate-puzzles.ts`)
   - 격자 연결성 확인 (모든 빈 칸이 연결)
   - 클루 번호/위치 정확성 확인

### Phase 2 — 백엔드 핵심
3. `types.ts` / `constants.ts` / `errors.ts` 업데이트
4. `crossword/crossword.service.ts` 구현
5. `crossword/crossword.router.ts` 구현 (check / hint 포함)
6. `routes.ts`에 `/api/crossword` 등록

### Phase 3 — 프론트엔드
7. `api.ts`에 crossword API 함수 추가
8. `features/crossword/store.ts` 구현 (키보드 내비게이션 포함)
9. `components/CrosswordGrid.tsx` 구현 (CSS Grid + framer-motion)
10. `components/CluePanel.tsx` 구현
11. `pages/CrosswordPage.tsx` + `features/crossword/components/CrosswordGame.tsx`
12. `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 4 — 테스트
13. 단위 테스트 (service + puzzle validation)
14. 통합 테스트
15. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/crossword.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `createGame()` | grid 5×5, clues 비어있지 않음, filledGrid 전부 null |
| `submitGuess()` 정상 입력 | filledGrid 업데이트 |
| `submitGuess()` 블랙 칸 | AppError(INVALID_CELL) |
| `computeSolvedClues()` | 단어 완성 시 solvedClues 업데이트 |
| `checkComplete()` | 모든 빈칸 정답 시 true |
| 퍼즐 유효성 | 모든 퍼즐 격자 연결성 확인 |

### 통합 테스트 (`tests/integration/crossword.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | gridMeta, clues 반환 (정답 미포함 확인) |
| `POST /:id/guess` 셀 입력 | filledGrid 업데이트 |
| `POST /:id/check` | errors 배열 반환 |
| `POST /:id/hint` | 해당 셀 공개 |
| `POST /:id/hint` 초과 | 400 NO_HINTS_LEFT |
| 모든 칸 정답 입력 후 마지막 guess | isComplete=true, isActive=false |

### E2E 테스트 (`tests/e2e/crossword.spec.ts`)

```
1. /crossword 이동 → 격자 + 클루 표시 확인
2. 클루 클릭 → 해당 단어 칸 강조 확인
3. 키보드로 단어 입력 → 격자 채워짐 확인
4. "Check" 클릭 → 오류 칸 표시 확인
5. 힌트 버튼 클릭 → 칸 자동 채워짐 확인
6. 모든 정답 입력 → 완성 오버레이 표시 확인
```

---

## 부록: 난이도 기준

| 난이도 | 격자 검정 칸 수 | 클루 스타일 | 단어 난이도 |
|--------|---------------|-----------|-----------|
| Easy   | 많음 (짧은 단어) | 직접적 정의 | 기본 어휘 |
| Medium | 중간 | 연상/문맥 | 일반 어휘 |
| Hard   | 적음 (긴 단어, 더 복잡한 교차) | 농담/언어유희 | 고급 어휘 |

초기 구현: Easy 퍼즐 10개 + Medium 퍼즐 10개로 시작.
