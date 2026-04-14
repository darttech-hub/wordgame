# Word Chain (끝말잇기) 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 이전 단어의 마지막 글자로 시작하는 새 단어를 연속으로 이어가는 끝말잇기 게임.

**컨셉**:
- 영어 끝말잇기: 이전 단어의 마지막 글자로 시작하는 새 단어를 입력.
- 서버가 첫 단어를 제시하고 플레이어가 이어간다.
- 같은 단어를 두 번 사용하면 패배.
- 제한 시간(30초) 내에 단어를 입력해야 한다.
- 연속 성공 횟수(체인)가 기록으로 남는다.

**플레이 흐름**:
1. 서버가 시작 단어 제시 (예: `CRANE`)
2. 플레이어가 `E`로 시작하는 단어 입력 (예: `EAGLE`)
3. 다음 단어는 `E`로 시작해야 함
4. 30초 내 미입력 또는 규칙 위반 → 게임 종료
5. 체인 길이(총 입력 단어 수)가 최종 기록

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 체인 규칙 | 이전 단어의 마지막 글자 = 다음 단어의 첫 글자 |
| 단어 최소 길이 | 3글자 이상 |
| 제한 시간 | 단어당 30초 |
| 중복 | 이미 사용한 단어 재사용 불가 |
| 유효성 | 단어 목록에 존재해야 함 |
| 패배 조건 | 시간 초과 / 중복 단어 / 유효하지 않은 단어 / 규칙 위반 |
| 승리 조건 | 없음 (무한 도전, 기록 갱신 방식) |
| 점수 | 체인 길이(단어 수) = 기록 |
| 시작 단어 | 서버가 3~5글자 단어로 시작 |

**특이 케이스**:
- 단어가 Q, X, Z 로 끝나는 경우: 해당 글자로 시작하는 단어가 없을 수 있음
  → 서버가 시작 단어 선정 시 이런 글자로 끝나는 단어 제외
- 체인이 막히는 글자(유효 단어 없음)로 끝날 경우: 별도 처리 불필요 (플레이어 책임)

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'scramble' | 'spellingbee' | 'wordchain';

export interface WordChainState {
  currentWord: string;        // 현재 이어가야 할 단어의 마지막 글자 기준
  lastWord: string;           // 플레이어가 마지막으로 입력한 단어
  usedWords: string[];        // 사용된 모든 단어 목록
  chainLength: number;        // 현재 체인 길이
  timeLimit: number;          // 단어당 제한 시간(초)
  lastGuessAt: string;        // 마지막 입력 시각 (ISO) — 타임아웃 검증
  startWord: string;          // 서버가 제시한 첫 단어
}

export interface WordChainGuessResult {
  word: string;
  nextStartLetter: string;   // 다음 단어가 시작해야 할 글자
  chainLength: number;
  usedWords: string[];
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const WORDCHAIN = {
  TIME_LIMIT: 30,          // 초
  MIN_WORD_LENGTH: 3,
  // 시작 단어로 사용 불가한 끝글자 (다음 단어가 없는 글자)
  DEAD_END_LETTERS: ['Q', 'X'] as const,
} as const;
```

### 3-2. 서비스 (`src/server/games/wordchain/wordchain.service.ts`)

```typescript
function pickStartWord(): string {
  // 마지막 글자가 Q, X가 아닌 단어 필터링 후 랜덤 선택
  const candidates = CHAIN_WORDS.filter(w =>
    w.length >= 3 &&
    w.length <= 5 &&
    !WORDCHAIN.DEAD_END_LETTERS.includes(w[w.length - 1] as never)
  );
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const wordChainService: GameModule = {
  gameType: 'wordchain',

  createGame(): GameSession {
    const startWord = pickStartWord();
    return {
      id: randomUUID(),
      gameType: 'wordchain',
      isActive: true, isWon: false, attempts: 0,
      state: {
        currentWord: startWord,
        lastWord: startWord,
        usedWords: [startWord],
        chainLength: 0,
        timeLimit: WORDCHAIN.TIME_LIMIT,
        lastGuessAt: new Date().toISOString(),
        startWord,
      } as WordChainState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as WordChainState;
    const word = input.trim().toUpperCase();

    // 시간 초과 검증
    const elapsed = (Date.now() - new Date(state.lastGuessAt).getTime()) / 1000;
    if (elapsed > state.timeLimit) {
      session.isActive = false; session.isWon = false;
      throw new AppError('TIME_OVER', `${state.timeLimit}초가 초과되었습니다`, 409);
    }

    // 글자 검증
    if (word.length < WORDCHAIN.MIN_WORD_LENGTH)
      throw new AppError('TOO_SHORT', `최소 ${WORDCHAIN.MIN_WORD_LENGTH}글자 이상 입력하세요`);
    const requiredFirst = state.lastWord[state.lastWord.length - 1];
    if (word[0] !== requiredFirst)
      throw new AppError('CHAIN_BROKEN', `'${requiredFirst}'로 시작해야 합니다`);
    if (state.usedWords.includes(word))
      throw new AppError('ALREADY_USED', '이미 사용한 단어입니다');
    if (!CHAIN_WORD_SET.has(word))
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');

    state.usedWords.push(word);
    state.lastWord = word;
    state.chainLength++;
    state.lastGuessAt = new Date().toISOString();
    session.attempts++;

    const nextStartLetter = word[word.length - 1];

    return {
      attempt: session.attempts,
      input: word,
      result: { word, nextStartLetter, chainLength: state.chainLength, usedWords: state.usedWords },
      isCorrect: true,
      isGameOver: false,
    };
  },

  getPublicView(session, guesses) {
    const state = session.state as WordChainState;
    const elapsed = (Date.now() - new Date(state.lastGuessAt).getTime()) / 1000;
    const timeLeft = Math.max(0, state.timeLimit - elapsed);
    return {
      id: session.id, gameType: 'wordchain',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      startWord: state.startWord,
      lastWord: session.isActive ? state.lastWord : state.lastWord,
      nextStartLetter: state.lastWord[state.lastWord.length - 1],
      chainLength: state.chainLength,
      usedWords: state.usedWords,
      timeLeft: Math.round(timeLeft),
      timeLimit: state.timeLimit,
      createdAt: session.createdAt,
    };
  },
};
```

### 3-3. 커스텀 라우터 (`src/server/games/wordchain/wordchain.router.ts`)

기본 `createGameRouter` 라우트에 게임 포기(give up) 엔드포인트 추가:

```typescript
// POST /:gameId/giveup — 플레이어가 직접 포기
router.post('/:gameId/giveup', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', ...);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', ...);

  const state = session.state as WordChainState;
  session.isActive = false;
  session.isWon = false;
  repository.save(session);

  res.json({ success: true, data: {
    chainLength: state.chainLength,
    usedWords: state.usedWords,
  }, timestamp: now() });
}));
```

### 3-4. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/wordchain/start` | 새 게임 시작 (서버가 시작 단어 제시) |
| `POST` | `/api/wordchain/:id/guess` | 다음 단어 제출 |
| `POST` | `/api/wordchain/:id/giveup` | 게임 포기 |
| `GET`  | `/api/wordchain/:id` | 현재 상태 + 남은 시간 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/wordchain/store.ts`)

```typescript
interface WordChainStore {
  game: WordChainGame | null;
  currentInput: string;
  timeLeft: number;            // 클라이언트 카운트다운
  isLoading: boolean;
  error: string | null;
  chainHistory: ChainEntry[];  // { word, timestamp } 시각화용
  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  giveUp: () => Promise<void>;
  tick: () => void;
  setInput: (v: string) => void;
  reset: () => void;
}

interface ChainEntry {
  word: string;
  index: number;
}
```

### 4-2. 컴포넌트 트리

```
WordChainPage
└── WordChainGame
    ├── ChainDisplay         # 체인 히스토리 스크롤 목록
    │   └── ChainWord × N   # 각 단어 (화살표 연결)
    ├── CurrentPrompt        # "E 로 시작하는 단어를 입력하세요"
    ├── TimerRing            # 원형 카운트다운 타이머
    ├── ChainInput           # 단어 입력 필드 + Submit
    ├── GiveUpButton         # 포기 버튼
    └── ResultOverlay        # 게임 종료 시 체인 기록 표시
```

### 4-3. UI/UX 핵심 요소

- **ChainDisplay**: 최근 입력된 단어들이 세로로 쌓이고 위로 스크롤.
  - 각 단어 사이에 작은 화살표(→) 표시.
  - 마지막 글자와 다음 첫 글자를 강조 색상(노란색)으로 표시.
  - `AnimatePresence` + `layout` prop으로 새 단어 삽입 애니메이션.
- **TimerRing**: SVG 원형 타이머.
  - `strokeDashoffset` 애니메이션으로 30초 카운트다운 시각화.
  - 10초 이하 빨간색, 경고음(선택적).
- **CurrentPrompt**: 다음 시작 글자를 크고 굵게 강조 표시.
  - 글자 변경 시 `scale` 바운스 애니메이션.
- **ChainInput**: 첫 글자 자동 완성 제안(선택적), Enter 키 제출.
- **ResultOverlay**: 달성한 체인 길이 + 전체 단어 목록 표시. 신기록이면 특별 효과.

---

## 5. 단어 데이터 전략

**`src/server/games/wordchain/words.ts`** 신규 파일:
- 3글자 이상 영어 단어 목록 (`CHAIN_WORDS` 배열, `CHAIN_WORD_SET` Set).
- 기존 `WORD_LIST`(5글자) + 추가 3~4글자, 6~8글자 단어.
- 최소 5,000단어 이상 권장 (체인이 막히지 않도록).
- 고유명사, 약어 제외.

**글자별 시작 단어 인덱스** (선택적 최적화):
```typescript
// 성능을 위해 첫 글자별 단어 인덱스 미리 계산
export const CHAIN_WORDS_BY_FIRST_LETTER: Record<string, string[]> = {};
for (const word of CHAIN_WORDS) {
  const first = word[0];
  (CHAIN_WORDS_BY_FIRST_LETTER[first] ??= []).push(word);
}
```

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'wordchain'` 추가.
- **`constants.ts`**: `WORDCHAIN` 상수 추가.
- **`types.ts`**: `WordChainState`, `WordChainGuessResult` 추가.
- **`errors.ts`**: `TIME_OVER`, `CHAIN_BROKEN`, `ALREADY_USED`, `INVALID_WORD`, `TOO_SHORT` ErrorCode 추가 (일부 타 게임과 공유 가능).
- **`routes.ts`**: `/api/wordchain` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: `attempts` = 체인 길이, `bestAttempts`가 자연스럽게 최고 체인 기록으로 활용됨.

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `wordchain/words.ts` 단어 목록 작성 (3글자 이상 5,000+)
3. `wordchain/wordchain.service.ts` 구현
4. `wordchain/wordchain.router.ts` 구현 (giveup 엔드포인트 포함)
5. `routes.ts`에 `/api/wordchain` 등록

### Phase 2 — 프론트엔드
6. `api.ts`에 wordchain API 함수 추가
7. `features/wordchain/store.ts` 구현 (타이머 + 체인 히스토리)
8. `components/ChainDisplay.tsx`, `TimerRing.tsx` 구현
9. `pages/WordChainPage.tsx` + `features/wordchain/components/WordChainGame.tsx`
10. `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
11. 단위 테스트
12. 통합 테스트
13. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/wordchain.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `createGame()` | startWord가 CHAIN_WORD_SET에 있음, usedWords=[startWord] |
| `submitGuess()` 정상 체인 | chainLength 증가, lastWord 업데이트 |
| `submitGuess()` 체인 규칙 위반 | AppError(CHAIN_BROKEN) |
| `submitGuess()` 중복 단어 | AppError(ALREADY_USED) |
| `submitGuess()` 유효하지 않은 단어 | AppError(INVALID_WORD) |
| `submitGuess()` 타임아웃 | AppError(TIME_OVER) |
| `submitGuess()` 너무 짧은 단어 | AppError(TOO_SHORT) |
| `getPublicView()` | timeLeft 올바르게 계산 |

### 통합 테스트 (`tests/integration/wordchain.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | startWord, nextStartLetter 반환 |
| `POST /:id/guess` 체인 성공 | chainLength=1, nextStartLetter 갱신 |
| `POST /:id/guess` 체인 위반 | 400 CHAIN_BROKEN |
| `POST /:id/guess` 중복 | 400 ALREADY_USED |
| `POST /:id/giveup` | isActive=false, chainLength 반환 |

### E2E 테스트 (`tests/e2e/wordchain.spec.ts`)

```
1. /wordchain 이동 → 시작 단어 표시 확인
2. 올바른 체인 단어 입력 → 체인 히스토리 업데이트 확인
3. 타이머 카운트다운 확인
4. 잘못된 단어 입력 → 오류 메시지 표시 확인
5. "포기" 클릭 → 최종 체인 기록 표시 확인
```

---

## 부록: 한국어 끝말잇기 확장 고려사항

향후 한국어 끝말잇기 지원 시:
- 형태소 분석이 필요 (마지막 글자 추출 시 받침 처리).
- `GameType`에 `'wordchain-ko'` 추가하거나 `options.language` 파라미터로 구분.
- 한국어 단어 목록 별도 관리 필요.
- 현재 계획에서는 영어만 구현, 한국어는 v2로 예약.
