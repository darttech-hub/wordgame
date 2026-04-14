# Word Search 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 15×15 글자 격자 안에 숨겨진 단어를 모두 찾는 클래식 단어 찾기 게임.

**컨셉**:
- 클래식 워드서치: 격자 안에 가로/세로/대각선으로 숨겨진 단어들을 찾아낸다.
- 단어는 8방향(가로, 세로, 대각선, 역방향 포함)으로 배치된다.
- 테마(동물, 과일, 나라 등)별로 단어 세트가 준비된다.
- 힌트를 사용해 단어 위치를 공개할 수 있다 (최대 3회).
- 모든 단어를 찾으면 클리어.

**플레이 흐름**:
1. 서버가 테마 선택 후 15×15 격자 생성 (단어 배치 후 나머지 셀 랜덤 채움)
2. 플레이어에게 격자 + 찾을 단어 목록 제공
3. 플레이어가 시작 셀과 끝 셀 좌표 제출 (`r1,c1,r2,c2`)
4. 서버가 해당 범위의 단어 확인 후 정답 여부 반환
5. 모든 단어 발견 시 클리어

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 격자 크기 | 15×15 (225개 셀) |
| 단어 방향 | 8방향 (가로·세로·대각선 + 역방향) |
| 단어 수 | 테마당 10~15개 |
| 선택 방법 | 시작-끝 셀 좌표 제출 (`r1,c1,r2,c2`) |
| 힌트 | 최대 3회 (단어 1개의 위치 공개) |
| 제한 시간 | 없음 |
| 승리 조건 | 모든 숨겨진 단어 발견 |
| 대소문자 | 격자는 대문자, 입력은 대소문자 무관 |

**특이 케이스**:
- 단어가 서로 교차하는 경우 허용 (셀 공유 가능).
- 역방향 단어: 예를 들어 `LEVEL`은 왼쪽에서 오른쪽 = 오른쪽에서 왼쪽 모두 같으므로 명시적 방향 저장.
- 이미 찾은 단어 재선택 → 오류 없이 무시 (피드백만 제공).

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'connections' | 'wordladder' | 'boggle' | 'wordsearch';

export type WordSearchDirection =
  | 'right' | 'left' | 'down' | 'up'
  | 'down-right' | 'down-left' | 'up-right' | 'up-left';

export interface WordPlacement {
  word: string;
  startRow: number;
  startCol: number;
  direction: WordSearchDirection;
}

export interface WordSearchState {
  grid: string[][];                    // 15×15 글자 배열
  hiddenWords: string[];               // 찾을 단어 목록 (클라이언트에 공개)
  foundWords: string[];                // 플레이어가 찾은 단어들
  placements: WordPlacement[];         // 각 단어의 위치/방향 (서버만 보유)
  hintCount: number;                   // 남은 힌트 횟수
  theme: string;                       // 테마명
}

export interface WordSearchGuessResult {
  word: string;
  placement: WordPlacement;
  foundCount: number;
  totalCount: number;
  isSolved: boolean;
}

export interface WordSearchHintResult {
  word: string;
  placement: WordPlacement;
  hintCount: number;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const WORDSEARCH = {
  GRID_SIZE: 15,
  MAX_HINTS: 3,
  DIRECTIONS: ['right', 'left', 'down', 'up', 'down-right', 'down-left', 'up-right', 'up-left'] as const,
} as const;
```

### 3-2. 격자 생성 로직 (`src/server/games/wordsearch/grid.ts`)

```typescript
// 방향별 델타 (row, col)
const DIRECTION_DELTAS: Record<WordSearchDirection, [number, number]> = {
  right:      [0,  1], left:      [0, -1],
  down:       [1,  0], up:        [-1, 0],
  'down-right': [1, 1], 'down-left': [1, -1],
  'up-right': [-1, 1], 'up-left':  [-1, -1],
};

function placeWord(grid: string[][], word: string): WordPlacement | null {
  const directions = shuffle([...WORDSEARCH.DIRECTIONS]);
  for (const dir of directions) {
    const [dr, dc] = DIRECTION_DELTAS[dir];
    // 시작 위치 랜덤 시도
    for (let attempt = 0; attempt < 50; attempt++) {
      const r = Math.floor(Math.random() * WORDSEARCH.GRID_SIZE);
      const c = Math.floor(Math.random() * WORDSEARCH.GRID_SIZE);
      if (canPlace(grid, word, r, c, dr, dc)) {
        doPlace(grid, word, r, c, dr, dc);
        return { word, startRow: r, startCol: c, direction: dir };
      }
    }
  }
  return null;
}

function generateGrid(words: string[]): { grid: string[][]; placements: WordPlacement[] } {
  const grid: string[][] = Array.from({ length: 15 }, () => Array(15).fill(''));
  const placements: WordPlacement[] = [];
  for (const word of words) {
    const placement = placeWord(grid, word);
    if (placement) placements.push(placement);
  }
  // 빈 셀을 랜덤 알파벳으로 채움
  for (let r = 0; r < 15; r++)
    for (let c = 0; c < 15; c++)
      if (!grid[r][c]) grid[r][c] = randomLetter();
  return { grid, placements };
}
```

### 3-3. 서비스 (`src/server/games/wordsearch/wordsearch.service.ts`)

```typescript
export const wordSearchService: GameModule = {
  gameType: 'wordsearch',

  createGame(options?: { theme?: string }): GameSession {
    const theme = options?.theme ?? randomTheme();
    const themeData = THEMES[theme];
    const words = shuffle([...themeData.words]).slice(0, 12);
    const { grid, placements } = generateGrid(words);

    return {
      id: randomUUID(),
      gameType: 'wordsearch',
      isActive: true, isWon: false, attempts: 0,
      state: {
        grid, hiddenWords: words, foundWords: [],
        placements, hintCount: WORDSEARCH.MAX_HINTS, theme,
      } as WordSearchState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as WordSearchState;
    // input: "r1,c1,r2,c2"
    const [r1, c1, r2, c2] = input.split(',').map(Number);
    if ([r1, c1, r2, c2].some(n => isNaN(n) || n < 0 || n >= WORDSEARCH.GRID_SIZE))
      throw new AppError('INVALID_SELECTION', '유효하지 않은 좌표입니다');

    // 선택된 범위에 해당하는 단어 찾기
    const matched = state.placements.find(p => {
      const [dr, dc] = DIRECTION_DELTAS[p.direction];
      const endR = p.startRow + dr * (p.word.length - 1);
      const endC = p.startCol + dc * (p.word.length - 1);
      return (p.startRow === r1 && p.startCol === c1 && endR === r2 && endC === c2) ||
             (p.startRow === r2 && p.startCol === c2 && endR === r1 && endC === c1);
    });

    if (!matched) throw new AppError('INVALID_SELECTION', '해당 범위에 단어가 없습니다');
    if (state.foundWords.includes(matched.word))
      throw new AppError('ALREADY_FOUND', '이미 찾은 단어입니다');

    state.foundWords.push(matched.word);
    session.attempts++;
    const isSolved = state.foundWords.length === state.hiddenWords.length;
    if (isSolved) { session.isActive = false; session.isWon = true; }

    return {
      attempt: session.attempts,
      input,
      result: { word: matched.word, placement: matched,
                foundCount: state.foundWords.length, totalCount: state.hiddenWords.length, isSolved },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session, _guesses) {
    const state = session.state as WordSearchState;
    return {
      id: session.id, gameType: 'wordsearch',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      grid: state.grid,
      hiddenWords: state.hiddenWords,
      foundWords: state.foundWords,
      hintCount: state.hintCount,
      theme: state.theme,
      // 종료 시 모든 위치 공개
      placements: !session.isActive ? state.placements : undefined,
    };
  },
};
```

### 3-4. 레포지토리 (`src/server/games/wordsearch/wordsearch.repository.ts`)

```typescript
import { GameRepository } from '../GameRepository.js';
export const wordSearchRepository = new GameRepository();
```

### 3-5. 커스텀 라우터 (`src/server/games/wordsearch/wordsearch.router.ts`)

```typescript
// POST /:gameId/hint — 단어 1개 위치 공개
router.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as WordSearchState;
  if (state.hintCount <= 0) throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 409);

  // 아직 못 찾은 단어 중 랜덤 1개 선택
  const remaining = state.placements.filter(p => !state.foundWords.includes(p.word));
  if (remaining.length === 0) throw new AppError('GAME_ALREADY_ENDED', '모든 단어를 찾았습니다', 409);

  const hinted = remaining[Math.floor(Math.random() * remaining.length)];
  state.hintCount--;
  repository.save(session);

  res.json({ success: true, data: {
    word: hinted.word, placement: hinted, hintCount: state.hintCount,
  } as WordSearchHintResult, timestamp: new Date().toISOString() });
}));
```

### 3-6. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/wordsearch/start` | 새 게임 시작 (body: `{ theme? }`) |
| `POST` | `/api/wordsearch/:id/guess` | 범위 제출 (`r1,c1,r2,c2`) |
| `POST` | `/api/wordsearch/:id/hint` | 힌트 요청 (단어 위치 공개) |
| `GET`  | `/api/wordsearch/:id` | 현재 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/wordsearch/store.ts`)

```typescript
interface WordSearchStore {
  game: WordSearchGame | null;
  dragStart: { row: number; col: number } | null;
  dragEnd: { row: number; col: number } | null;
  isDragging: boolean;
  hintedPlacements: WordPlacement[];   // 힌트로 공개된 위치들
  isLoading: boolean;
  error: string | null;
  startGame: (theme?: string) => Promise<void>;
  startDrag: (row: number, col: number) => void;
  updateDrag: (row: number, col: number) => void;
  endDrag: () => Promise<void>;        // 드래그 종료 시 guess 제출
  requestHint: () => Promise<void>;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
WordSearchPage
└── WordSearchGame
    ├── ThemeHeader           # 테마명 표시 (예: "Animals")
    ├── GameBody              # 격자 + 단어 목록 수평 배치
    │   ├── WordSearchGrid    # 15×15 격자 (드래그 선택)
    │   │   ├── GridCell × 225  # 셀, 선택/찾음 상태에 따라 강조
    │   │   └── SelectionOverlay  # 현재 드래그 선택 범위 표시
    │   └── WordList          # 찾을 단어 체크리스트
    │       └── WordItem × N  # 찾으면 취소선, 힌트 시 색상 강조
    ├── HintButton            # "힌트 사용 (N회 남음)"
    └── ResultOverlay         # 모두 찾으면 클리어 오버레이
```

### 4-3. UI/UX 핵심 요소

- **WordSearchGrid**: 마우스/터치 드래그로 시작-끝 셀 선택.
  - 드래그 중 직선(8방향 중 가장 가까운 방향) 자동 스냅.
  - 찾은 단어는 해당 셀들이 색상 강조 (그룹별 다른 색).
  - 힌트 단어는 점선 테두리로 강조.
- **WordList**: 찾은 단어에 취소선(`line-through`), 힌트 공개된 단어는 노란색 배경.
- **HintButton**: 남은 횟수 표시, 0회 시 비활성화.
- **SelectionOverlay**: 드래그 중 SVG 반투명 라인으로 선택 범위 표시.
- **ResultOverlay**: 모든 단어 발견 시 축하 애니메이션 + "🎉 완성!" 메시지.

---

## 5. 단어 데이터 전략

**`src/server/games/wordsearch/themes.ts`** 신규 파일:
- 테마별 단어 세트 하드코딩.
- 각 테마는 15개 이상의 단어 보유 (게임 시 12개 랜덤 선택).
- 초기 테마 목록:
  ```typescript
  export const THEMES: Record<string, { label: string; words: string[] }> = {
    animals:    { label: 'Animals',    words: ['LION', 'TIGER', 'ELEPHANT', ...] },
    fruits:     { label: 'Fruits',     words: ['APPLE', 'BANANA', 'CHERRY', ...] },
    countries:  { label: 'Countries',  words: ['FRANCE', 'JAPAN', 'BRAZIL', ...] },
    sports:     { label: 'Sports',     words: ['SOCCER', 'TENNIS', 'BOXING', ...] },
    colors:     { label: 'Colors',     words: ['RED', 'BLUE', 'GREEN', 'PURPLE', ...] },
    space:      { label: 'Space',      words: ['MOON', 'STAR', 'PLANET', 'COMET', ...] },
    food:       { label: 'Food',       words: ['PIZZA', 'SUSHI', 'PASTA', 'TACOS', ...] },
    music:      { label: 'Music',      words: ['GUITAR', 'PIANO', 'DRUM', 'VIOLIN', ...] },
  };
  ```
- 단어 길이: 3~10글자 (15×15 격자에 배치 가능하도록).

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'wordsearch'` 추가.
- **`constants.ts`**: `WORDSEARCH` 상수 추가.
- **`types.ts`**: `WordSearchDirection`, `WordPlacement`, `WordSearchState`, `WordSearchGuessResult`, `WordSearchHintResult` 추가.
- **`errors.ts`**: `INVALID_SELECTION`(유효하지 않은 좌표/범위), `NO_HINTS_LEFT`(기존 공유 가능) ErrorCode 추가.
- **`routes.ts`**: `/api/wordsearch` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: `attempts` = 제출 횟수, `isWon`으로 클리어 여부 구분.

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `wordsearch/themes.ts` — 8개 테마 × 15개 단어 이상 작성
3. `wordsearch/grid.ts` — `generateGrid`, `placeWord`, `canPlace` 로직
4. `wordsearch/wordsearch.service.ts` 구현
5. `wordsearch/wordsearch.repository.ts` — `new GameRepository()` 인스턴스 생성
6. `wordsearch/wordsearch.router.ts` 구현 (hint 엔드포인트 포함)
7. `routes.ts`에 `/api/wordsearch` 등록

### Phase 2 — 프론트엔드
7. `api.ts`에 `WordSearchGame` 인터페이스 + `api.wordsearch` 객체 추가
8. `features/wordsearch/store.ts` 구현 (드래그 상태 관리)
9. `components/WordSearchGrid.tsx`, `WordList.tsx` 구현
10. `features/wordsearch/components/WordSearchGame.tsx` 구현
11. `pages/WordSearchPage.tsx` + `WordSearchPage.module.css` + `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
12. 단위 테스트 (grid 생성, placeWord, submitGuess 검증)
13. 통합 테스트 — 파일 상단에 `setDbPath(':memory:')` 먼저 호출 후 앱 import
14. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/wordsearch.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `generateGrid()` | 15×15, 모든 단어 배치됨, 빈 셀 없음 |
| `placeWord()` | 단어가 지정 방향으로 올바르게 배치 |
| `submitGuess()` 정답 | foundWords 업데이트, placement 반환 |
| `submitGuess()` 역방향 정답 | 역방향 선택도 정답 처리 |
| `submitGuess()` 빈 범위 | AppError(INVALID_SELECTION) |
| `submitGuess()` 이미 찾은 단어 | AppError(ALREADY_FOUND) |
| `submitGuess()` 마지막 단어 | isSolved=true |
| 힌트 요청 | hintCount 감소, placement 반환 |
| 힌트 0회 요청 | AppError(NO_HINTS_LEFT) |

### 통합 테스트 (`tests/integration/wordsearch.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | grid 15×15, hiddenWords, hintCount=3 반환 |
| `POST /:id/guess` 정답 범위 | word, placement, foundCount 반환 |
| `POST /:id/guess` 잘못된 범위 | 400 INVALID_SELECTION |
| `POST /:id/hint` | word, placement, hintCount 감소 |
| `POST /:id/hint` 0회 | 409 NO_HINTS_LEFT |
| 모든 단어 찾기 → `GET /:id` | isWon=true, placements 공개 |

### E2E 테스트 (`tests/e2e/wordsearch.spec.ts`)

```
1. /wordsearch 이동 → 15×15 격자 + 단어 목록 표시 확인
2. 단어 드래그 선택 → 정답 시 셀 강조 + 단어 취소선 확인
3. 잘못된 범위 선택 → 오류 피드백 확인
4. 힌트 버튼 클릭 → 단어 위치 강조 + 힌트 횟수 감소 확인
5. 모든 단어 발견 → 클리어 오버레이 표시 확인
```
