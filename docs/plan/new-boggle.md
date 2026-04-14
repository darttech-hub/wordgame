# Boggle 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 4×4 글자 격자에서 인접한 글자들을 연결해 최대한 많은 단어를 찾는 시간제한 게임.

**컨셉**:
- 고전 보드게임 Boggle의 디지털 버전.
- 인접한 셀(상하좌우+대각선, 8방향)을 연결해 단어를 만든다.
- 같은 셀을 한 단어에서 두 번 사용할 수 없다.
- 3분(180초) 제한 시간 내에 최대한 많은 단어를 찾아 점수를 쌓는다.
- 긴 단어일수록 더 많은 점수를 획득.

**플레이 흐름**:
1. 서버가 4×4 격자(16개 글자) 생성 후 제공
2. 서버는 해당 격자에서 만들 수 있는 모든 유효 단어를 사전 계산(DFS)
3. 플레이어가 격자에서 셀을 선택해 단어를 만들고 제출
4. 유효하면 점수 획득, 이미 찾은 단어는 재제출 불가
5. 3분 후 또는 플레이어가 종료 시 최종 점수 기록

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 격자 크기 | 4×4 (16개 셀) |
| 이동 방향 | 8방향 인접 셀 (상하좌우+대각선) |
| 셀 재사용 | 한 단어에서 같은 셀 재사용 불가 |
| 최소 단어 길이 | 3글자 이상 |
| 제한 시간 | 180초 (3분) |
| 점수 | 3글자=1, 4글자=1, 5글자=2, 6글자=3, 7글자=5, 8글자+=11 |
| 중복 | 이미 찾은 단어 재제출 불가 |
| 승리 조건 | 없음 (점수 기록 방식) |

**특이 케이스**:
- `Qu` 처리: Q 타일은 'QU'로 취급 (표준 Boggle 규칙, 선택적 구현).
- 격자 생성 시 모음 분포 보장: 최소 4개 이상의 모음(A/E/I/O/U) 포함.
- 시간 종료 후에는 제출 불가 (서버에서 `startedAt` 기준 검증).

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'connections' | 'wordladder' | 'boggle';

export interface BoggleCell {
  row: number;
  col: number;
}

export interface BoggleState {
  grid: string[][];             // 4×4 글자 배열
  foundWords: string[];         // 플레이어가 찾은 단어들
  totalScore: number;
  timeLimit: number;            // 초 (기본 180)
  startedAt: string;            // ISO 시각 (타임아웃 검증)
  validWords: Set<string>;      // 서버만 보유 (클라이언트에 미전송)
}

export interface BoggleGuessResult {
  word: string;
  score: number;
  path: BoggleCell[];           // 사용된 셀 좌표 배열
  totalScore: number;
  foundCount: number;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const BOGGLE = {
  GRID_SIZE: 4,
  TIME_LIMIT: 180,              // 초
  MIN_WORD_LENGTH: 3,
  SCORES: { 3: 1, 4: 1, 5: 2, 6: 3, 7: 5 } as Record<number, number>,
  LONG_WORD_SCORE: 11,          // 8글자 이상
  MIN_VOWELS: 4,                // 격자 내 최소 모음 수
} as const;
```

### 3-2. 격자 생성 및 DFS (`src/server/games/boggle/grid.ts`)

```typescript
// 글자 빈도 가중치 (영어 자연 분포)
const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9,
  J: 1, K: 1, L: 4, M: 2, N: 6, O: 8, P: 2, R: 6, S: 4,
  T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

function generateGrid(): string[][] {
  // 모음 최소 4개 보장 후 나머지 빈도 기반 랜덤
  // 4×4 배열 반환
}

// DFS로 격자에서 만들 수 있는 모든 유효 단어 탐색
function findAllWords(grid: string[][], wordSet: Set<string>): Set<string> {
  const results = new Set<string>();
  const dfs = (path: BoggleCell[], word: string, visited: boolean[][]) => {
    if (word.length >= BOGGLE.MIN_WORD_LENGTH && wordSet.has(word)) {
      results.add(word);
    }
    const { row, col } = path[path.length - 1];
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      const nr = row + dr, nc = col + dc;
      if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4 && !visited[nr][nc]) {
        visited[nr][nc] = true;
        dfs([...path, { row: nr, col: nc }], word + grid[nr][nc], visited);
        visited[nr][nc] = false;
      }
    }
  };
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const visited = Array.from({ length: 4 }, () => Array(4).fill(false));
    visited[r][c] = true;
    dfs([{ row: r, col: c }], grid[r][c], visited);
  }
  return results;
}

function scoreWord(word: string): number {
  if (word.length >= 8) return BOGGLE.LONG_WORD_SCORE;
  return BOGGLE.SCORES[word.length] ?? 0;
}

// 제출된 path의 인접성 검증
function validatePath(path: BoggleCell[], word: string, grid: string[][]): boolean {
  if (path.length !== word.length) return false;
  const usedCells = new Set<string>();
  for (let i = 0; i < path.length; i++) {
    const key = `${path[i].row},${path[i].col}`;
    if (usedCells.has(key)) return false;  // 셀 중복 사용
    if (grid[path[i].row][path[i].col] !== word[i]) return false;  // 글자 불일치
    if (i > 0) {
      const dr = Math.abs(path[i].row - path[i-1].row);
      const dc = Math.abs(path[i].col - path[i-1].col);
      if (dr > 1 || dc > 1) return false;  // 비인접
    }
    usedCells.add(key);
  }
  return true;
}
```

### 3-3. 서비스 (`src/server/games/boggle/boggle.service.ts`)

```typescript
export const boggleService: GameModule = {
  gameType: 'boggle',

  createGame(): GameSession {
    const grid = generateGrid();
    const validWords = findAllWords(grid, BOGGLE_WORD_SET);
    return {
      id: randomUUID(),
      gameType: 'boggle',
      isActive: true, isWon: false, attempts: 0,
      state: {
        grid, foundWords: [], totalScore: 0,
        timeLimit: BOGGLE.TIME_LIMIT,
        startedAt: new Date().toISOString(),
        validWords,
      } as BoggleState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as BoggleState;

    // 시간 초과 검증
    const elapsed = (Date.now() - new Date(state.startedAt).getTime()) / 1000;
    if (elapsed > state.timeLimit)
      throw new AppError('TIME_EXPIRED', '제한 시간이 종료되었습니다');

    // input 파싱: "WORD:r0c0,r1c1,..."
    const [word, pathStr] = input.split(':');
    const upperWord = word.trim().toUpperCase();
    const path: BoggleCell[] = pathStr.split(',').map(p => {
      const [row, col] = p.split('').map(Number);
      return { row, col };
    });

    if (upperWord.length < BOGGLE.MIN_WORD_LENGTH)
      throw new AppError('TOO_SHORT', `최소 ${BOGGLE.MIN_WORD_LENGTH}글자 이상 입력하세요`);
    if (!state.validWords.has(upperWord))
      throw new AppError('INVALID_WORD', '이 격자에서 만들 수 없는 단어입니다');
    if (state.foundWords.includes(upperWord))
      throw new AppError('ALREADY_FOUND', '이미 찾은 단어입니다');
    if (!validatePath(path, upperWord, state.grid))
      throw new AppError('INVALID_PATH', '유효하지 않은 경로입니다');

    const score = scoreWord(upperWord);
    state.foundWords.push(upperWord);
    state.totalScore += score;
    session.attempts++;

    return {
      attempt: session.attempts,
      input: upperWord,
      result: { word: upperWord, score, path, totalScore: state.totalScore, foundCount: state.foundWords.length },
      isCorrect: true,
      isGameOver: false,
    };
  },

  getPublicView(session, _guesses) {
    const state = session.state as BoggleState;
    const elapsed = (Date.now() - new Date(state.startedAt).getTime()) / 1000;
    const timeLeft = Math.max(0, state.timeLimit - elapsed);
    return {
      id: session.id, gameType: 'boggle',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      grid: state.grid,
      foundWords: state.foundWords,
      totalScore: state.totalScore,
      timeLeft: Math.round(timeLeft),
      timeLimit: state.timeLimit,
      totalValidWords: state.validWords.size,
    };
  },
};
```

### 3-4. 레포지토리 (`src/server/games/boggle/boggle.repository.ts`)

```typescript
import { GameRepository } from '../GameRepository.js';
export const boggleRepository = new GameRepository();
```

### 3-5. 커스텀 라우터 (`src/server/games/boggle/boggle.router.ts`)

```typescript
// POST /:gameId/finish — 시간 종료 또는 자발적 종료
router.post('/:gameId/finish', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '이미 종료된 게임입니다', 409);

  const state = session.state as BoggleState;
  session.isActive = false;
  session.isWon = state.totalScore > 0;
  repository.save(session);

  res.json({ success: true, data: {
    foundWords: state.foundWords,
    totalScore: state.totalScore,
    totalValidWords: state.validWords.size,
    allValidWords: [...state.validWords].sort(),  // 종료 시 공개
  }, timestamp: new Date().toISOString() });
}));
```

### 3-6. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/boggle/start` | 새 게임 시작 (4×4 격자 반환) |
| `POST` | `/api/boggle/:id/guess` | 단어 + 경로 제출 (`WORD:r0c0,r1c1,...`) |
| `POST` | `/api/boggle/:id/finish` | 게임 종료 (모든 유효 단어 공개) |
| `GET`  | `/api/boggle/:id` | 현재 상태 + 남은 시간 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/boggle/store.ts`)

```typescript
interface BoggleStore {
  game: BoggleGame | null;
  selectedPath: BoggleCell[];    // 현재 드래그/클릭으로 선택 중인 경로
  currentWord: string;           // 선택 경로에 해당하는 단어
  timeLeft: number;              // 클라이언트 카운트다운
  isLoading: boolean;
  error: string | null;
  lastResult: BoggleGuessResult | null;
  startGame: () => Promise<void>;
  selectCell: (cell: BoggleCell) => void;
  clearSelection: () => void;
  submitWord: () => Promise<void>;
  finishGame: () => Promise<void>;
  tick: () => void;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
BogglePage
└── BoggleGame
    ├── TimerBar              # 상단 수평 진행 바 (시간 시각화)
    ├── ScoreDisplay          # 현재 점수 + 찾은 단어 수
    ├── BoggleGrid            # 4×4 격자
    │   └── BoggleCell × 16  # 셀, 선택 시 강조 + path 라인
    ├── CurrentWordDisplay    # 현재 선택 중인 단어 표시
    ├── FoundWordsList        # 찾은 단어 목록 (점수 태그 포함)
    ├── ActionRow             # Clear / Submit / Finish 버튼
    └── ResultOverlay         # 종료 시 점수 + 전체 단어 목록
```

### 4-3. UI/UX 핵심 요소

- **BoggleGrid**: 클릭 또는 드래그로 셀 선택.
  - 선택된 셀은 파란색 강조, 선택 경로를 SVG 오버레이 라인으로 시각화.
  - 유효한 단어 완성 시 초록색, 유효하지 않으면 빨간색 피드백.
- **TimerBar**: 수평 진행 바, 30초 이하에서 빨간색으로 변화.
  - `framer-motion` `layoutId` 애니메이션으로 부드러운 줄어듦.
- **FoundWordsList**: 점수별 색상 구분 (1점=회색, 2점=파란, 3점=초록, 5점=보라, 11점=금색).
  - 새 단어 추가 시 위에서 슬라이드 인 애니메이션.
- **CurrentWordDisplay**: 선택 중인 글자들이 순서대로 표시, 유효 여부에 따라 색상 변경.
- **ResultOverlay**: 종료 후 찾지 못한 단어 목록도 표시 (학습 효과).

---

## 5. 단어 데이터 전략

**`src/server/games/boggle/words.ts`** 신규 파일:
- 3글자 이상 영어 단어 목록 (`BOGGLE_WORDS` 배열, `BOGGLE_WORD_SET` Set).
- 기존 단어 목록(5글자)에 3~4글자, 6~8글자 단어 추가.
- 최소 8,000단어 이상 권장 (격자에서 다양한 단어 발견 가능하도록).
- 고유명사, 약어 제외.
- DFS 사전 탐색 성능을 위해 Trie 자료구조 활용 고려:
  ```typescript
  class TrieNode { children: Map<string, TrieNode>; isEnd: boolean; }
  export const BOGGLE_TRIE = buildTrie(BOGGLE_WORDS);
  ```

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'boggle'` 추가.
- **`constants.ts`**: `BOGGLE` 상수 추가.
- **`types.ts`**: `BoggleCell`, `BoggleState`, `BoggleGuessResult` 추가.
- **`errors.ts`**: `INVALID_PATH`(비인접 셀 사용), `TIME_EXPIRED`(시간 초과) ErrorCode 추가.
- **`routes.ts`**: `/api/boggle` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: `totalScore` 기반 (attempts = 찾은 단어 수, score 별도 컬럼 필요 시 고려).

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `boggle/words.ts` 단어 목록 작성 (3글자 이상 8,000+)
3. `boggle/grid.ts` — `generateGrid`, `findAllWords`(DFS), `validatePath`, `scoreWord`
4. `boggle/boggle.service.ts` 구현
5. `boggle/boggle.repository.ts` — `new GameRepository()` 인스턴스 생성
6. `boggle/boggle.router.ts` 구현 (finish 엔드포인트 포함)
7. `routes.ts`에 `/api/boggle` 등록

### Phase 2 — 프론트엔드
7. `api.ts`에 `BoggleGame` 인터페이스 + `api.boggle` 객체 추가
8. `features/boggle/store.ts` 구현 (셀 선택, 타이머)
9. `components/BoggleGrid.tsx`, `TimerBar.tsx`, `FoundWordsList.tsx` 구현
10. `features/boggle/components/BoggleGame.tsx` 구현
11. `pages/BogglePage.tsx` + `BogglePage.module.css` + `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
12. 단위 테스트 (grid 생성, DFS, validatePath, scoreWord)
13. 통합 테스트 — 파일 상단에 `setDbPath(':memory:')` 먼저 호출 후 앱 import
14. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/boggle.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `generateGrid()` | 16글자, 모음 최소 4개 |
| `findAllWords()` | 알려진 격자에서 예상 단어 목록 포함 |
| `validatePath()` 유효 경로 | true 반환 |
| `validatePath()` 비인접 셀 | false 반환 |
| `validatePath()` 셀 중복 | false 반환 |
| `scoreWord()` 3~4글자 | 1점 |
| `scoreWord()` 5글자 | 2점 |
| `scoreWord()` 8글자 이상 | 11점 |
| `submitGuess()` 유효 단어+경로 | score, totalScore 반환 |
| `submitGuess()` 시간 초과 | AppError(TIME_EXPIRED) |
| `submitGuess()` 잘못된 경로 | AppError(INVALID_PATH) |
| `submitGuess()` 중복 단어 | AppError(ALREADY_FOUND) |

### 통합 테스트 (`tests/integration/boggle.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | grid 4×4, timeLeft=180 반환 |
| `POST /:id/guess` 유효 단어 | score, totalScore 증가 |
| `POST /:id/guess` 무효 단어 | 400 INVALID_WORD |
| `POST /:id/guess` 잘못된 경로 | 400 INVALID_PATH |
| `POST /:id/finish` | allValidWords 공개, isActive=false |
| `GET /:id` | foundWords, timeLeft 반환 |

### E2E 테스트 (`tests/e2e/boggle.spec.ts`)

```
1. /boggle 이동 → 4×4 격자 표시 확인
2. 셀 클릭으로 단어 선택 → CurrentWordDisplay 업데이트 확인
3. 유효한 단어 제출 → FoundWordsList에 추가 + 점수 증가 확인
4. 타이머 카운트다운 확인 (TimerBar 변화)
5. 종료 버튼 클릭 → 전체 유효 단어 목록 표시 확인
```
