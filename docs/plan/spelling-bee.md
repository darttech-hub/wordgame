# Spelling Bee (스펠링 비) 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 7개의 특정 글자만 사용해 최대한 많은 단어를 만들고 점수를 쌓는 게임.

**컨셉**:
- 서버가 7개 글자를 선정한다 (중앙 1개 필수 글자 + 주변 6개).
- 플레이어는 이 글자들만 이용해 4글자 이상의 단어를 자유롭게 입력한다.
- 단어는 **중앙 글자(center letter)를 반드시 포함**해야 한다.
- 제한 시간 없음 — 더 이상 단어가 떠오르지 않으면 게임 종료.
- 목표 점수(Genius 레벨)를 달성하면 특별 뱃지 획득.

**플레이 흐름**:
1. 게임 시작 → 7글자 허니콤(꿀벌집) 패널 표시
2. 단어 입력 → 유효하면 점수 추가 + 단어 목록에 등장
3. 같은 단어 재입력 불가, 글자셋 외 글자 포함 불가
4. 포인트 레벨(Beginner → Good → Amazing → Genius) 달성 표시
5. "게임 종료" 버튼으로 마무리 → 최종 점수 + 발견 단어 수 기록

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 글자 수 | 7개 (중앙 1 + 주변 6) |
| 단어 최소 길이 | 4글자 이상 |
| 필수 포함 | 중앙 글자 반드시 포함 |
| 사용 가능 글자 | 7개 글자 (반복 사용 가능) |
| 제한 시간 | 없음 (플레이어 자유 종료) |
| 점수 규칙 | 4글자=1점, 5글자=5점, 6글자=6점 이상, 판그램=+7 |
| 판그램(Pangram) | 7글자 모두 사용한 단어 (+7 보너스) |
| 레벨 임계값 | Beginner(0%), Good Start(5%), Moving Up(8%), Good(15%), Solid(25%), Nice(40%), Great(50%), Amazing(70%), Genius(100% of max) |
| 최대 점수 | 해당 글자셋으로 만들 수 있는 모든 단어의 총합 |

**점수 계산 상세**:
- 4글자 단어: 1점
- 5글자 단어: 5점
- N글자(N≥6) 단어: N점
- 판그램(7글자 모두 포함): +7 보너스

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'scramble' | 'spellingbee';

export interface SpellingBeeState {
  centerLetter: string;       // 필수 중앙 글자
  outerLetters: string[];     // 주변 6개 글자
  allLetters: string[];       // centerLetter + outerLetters (정렬됨)
  validWords: string[];       // 만들 수 있는 모든 유효 단어 (비공개)
  foundWords: string[];       // 플레이어가 찾은 단어들
  totalScore: number;         // 현재 점수
  maxScore: number;           // 달성 가능한 최대 점수
  pangrams: string[];         // 판그램 목록 (비공개)
}

export interface SpellingBeeGuessResult {
  word: string;
  score: number;
  isPangram: boolean;
  totalScore: number;
  level: string;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const SPELLINGBEE = {
  OUTER_LETTER_COUNT: 6,
  MIN_WORD_LENGTH: 4,
  LEVEL_THRESHOLDS: {
    'Beginner':   0,
    'Good Start': 0.05,
    'Moving Up':  0.08,
    'Good':       0.15,
    'Solid':      0.25,
    'Nice':       0.40,
    'Great':      0.50,
    'Amazing':    0.70,
    'Genius':     1.00,
  },
} as const;
```

### 3-2. 단어셋 선정 로직 (`src/server/games/spellingbee/letterSet.ts`)

```typescript
// 7개 글자 선정 알고리즘
function selectLetterSet(): { center: string; outer: string[] } {
  // 전략: 미리 검증된 letter set 목록에서 랜덤 선택
  // 각 set은 최소 20개 이상의 유효 단어를 만들 수 있어야 함
  return CURATED_LETTER_SETS[Math.floor(Math.random() * CURATED_LETTER_SETS.length)];
}

function computeValidWords(center: string, allLetters: string[], wordList: string[]): string[] {
  const letterSet = new Set(allLetters);
  return wordList.filter(word =>
    word.length >= SPELLINGBEE.MIN_WORD_LENGTH &&
    word.includes(center) &&
    [...word].every(c => letterSet.has(c))
  );
}

function scoreWord(word: string, allLetters: string[]): number {
  if (word.length === 4) return 1;
  const isPangram = allLetters.every(l => word.includes(l));
  return word.length + (isPangram ? 7 : 0);
}
```

### 3-3. 서비스 (`src/server/games/spellingbee/spellingbee.service.ts`)

```typescript
export const spellingBeeService: GameModule = {
  gameType: 'spellingbee',

  createGame(): GameSession {
    const { center, outer } = selectLetterSet();
    const allLetters = [center, ...outer];
    const validWords = computeValidWords(center, allLetters, SPELLING_BEE_WORDS);
    const pangrams = validWords.filter(w => allLetters.every(l => w.includes(l)));
    const maxScore = validWords.reduce((sum, w) => sum + scoreWord(w, allLetters), 0);

    return {
      id: randomUUID(),
      gameType: 'spellingbee',
      isActive: true, isWon: false, attempts: 0,
      state: {
        centerLetter: center,
        outerLetters: outer,
        allLetters,
        validWords,      // 서버만 알고 있음
        foundWords: [],
        totalScore: 0,
        maxScore,
        pangrams,
      } as SpellingBeeState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as SpellingBeeState;
    const word = input.trim().toUpperCase();

    // 검증
    if (word.length < SPELLINGBEE.MIN_WORD_LENGTH)
      throw new AppError('TOO_SHORT', `최소 ${SPELLINGBEE.MIN_WORD_LENGTH}글자 이상 입력하세요`);
    if (!word.includes(state.centerLetter))
      throw new AppError('MISSING_CENTER', `중앙 글자(${state.centerLetter})를 포함해야 합니다`);
    const letterSet = new Set(state.allLetters);
    if ([...word].some(c => !letterSet.has(c)))
      throw new AppError('INVALID_LETTERS', '사용할 수 없는 글자가 포함되어 있습니다');
    if (state.foundWords.includes(word))
      throw new AppError('ALREADY_FOUND', '이미 찾은 단어입니다');
    if (!state.validWords.includes(word))
      throw new AppError('NOT_A_WORD', '유효하지 않은 단어입니다');

    const score = scoreWord(word, state.allLetters);
    const isPangram = state.pangrams.includes(word);
    state.foundWords.push(word);
    state.totalScore += score;
    session.attempts++;

    const level = computeLevel(state.totalScore, state.maxScore);

    return {
      attempt: session.attempts,
      input: word,
      result: { word, score, isPangram, totalScore: state.totalScore, level },
      isCorrect: true,
      isGameOver: false,  // 플레이어가 직접 종료
    };
  },

  getPublicView(session, guesses) { ... }
};
```

### 3-4. 커스텀 라우터 (`src/server/games/spellingbee/spellingbee.router.ts`)

기본 `createGameRouter` 외 게임 종료 전용 엔드포인트 추가:

```typescript
// POST /:gameId/finish — 플레이어가 직접 게임 종료
router.post('/:gameId/finish', asyncHandler(async (req, res) => {
  const session = repository.findById(req.params['gameId'] as string);
  if (!session) throw new AppError('GAME_NOT_FOUND', ...);
  if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', ...);

  const state = session.state as SpellingBeeState;
  session.isActive = false;
  // 최소 1개 단어 찾으면 win 처리
  session.isWon = state.foundWords.length > 0;
  repository.save(session);

  res.json({ success: true, data: {
    foundWords: state.foundWords,
    totalScore: state.totalScore,
    maxScore: state.maxScore,
    pangrams: state.pangrams,  // 게임 종료 시 공개
  }, timestamp: now() });
}));
```

### 3-5. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/spellingbee/start` | 새 게임 시작 |
| `POST` | `/api/spellingbee/:id/guess` | 단어 제출 |
| `POST` | `/api/spellingbee/:id/finish` | 게임 종료 |
| `GET`  | `/api/spellingbee/:id` | 게임 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/spellingbee/store.ts`)

```typescript
interface SpellingBeeStore {
  game: SpellingBeeGame | null;
  currentInput: string;
  foundWords: string[];
  totalScore: number;
  level: string;
  isLoading: boolean;
  error: string | null;
  lastWord: { word: string; score: number; isPangram: boolean } | null;
  startGame: () => Promise<void>;
  submitGuess: () => Promise<void>;
  finishGame: () => Promise<void>;
  addLetter: (letter: string) => void;
  removeLetter: () => void;
  shuffleOuter: () => void;  // 주변 글자 시각적 재배치
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
SpellingBeePage
└── SpellingBeeGame
    ├── ScorePanel           # 현재 점수 + 레벨 진행 바
    │   └── LevelBadge       # Beginner → Genius 뱃지
    ├── HoneycombPanel       # 허니콤 형태의 7글자 버튼
    │   ├── CenterHex        # 중앙 글자 (강조 색상)
    │   └── OuterHex × 6    # 주변 글자 버튼
    ├── WordInput            # 현재 입력 중인 단어 표시
    ├── ActionRow            # Delete / Shuffle / Enter 버튼
    ├── FoundWordsList       # 찾은 단어 목록 (판그램 강조)
    └── ResultOverlay        # 게임 종료 시 요약 오버레이
```

### 4-3. UI/UX 핵심 요소

- **HoneycombPanel**: 육각형 SVG 타일 배치. 중앙=노란색, 주변=회색.
  ```
       [A] [B]
      [C] [*] [D]   (* = center)
       [E] [F]
  ```
- **WordInput**: 글자가 타이핑될 때 `framer-motion` spring 애니메이션.
- **점수 팝업**: 단어 입력 성공 시 `+N점` 팝업이 위로 떠오르다 사라짐 (`AnimatePresence`).
- **판그램 효과**: 판그램 단어 입력 시 허니콤 전체 골드 글로우 효과.
- **LevelBadge**: 레벨업 시 bounce + 색상 변화 애니메이션.
- **Shuffle 버튼**: 주변 6개 글자 위치를 무작위로 재배치 (시각적 힌트).

---

## 5. 단어 데이터 전략

**`src/server/games/spellingbee/words.ts`** 신규 파일:
- 대용량 영어 단어사전에서 4글자 이상 단어를 필터링해 `SPELLING_BEE_WORDS` 배열 생성.
- 최소 10,000+ 단어 필요 (기존 580+ WORD_LIST는 부족).
- 공개 도메인 단어 목록(예: SOWPODS, TWL) 활용 권장.

**`src/server/games/spellingbee/letterSets.ts`** 신규 파일:
- 미리 검증된 letter set 목록 (`CURATED_LETTER_SETS`).
- 각 set은 최소 20개 이상의 유효 단어와 1개 이상의 판그램 보장.
- 예시: `{ center: 'T', outer: ['A', 'L', 'E', 'R', 'N', 'I'] }`.
- 초기 구현: 100~200개 set 하드코딩, 향후 동적 생성으로 확장 가능.

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'spellingbee'` 추가.
- **`constants.ts`**: `SPELLINGBEE` 상수 추가.
- **`types.ts`**: `SpellingBeeState`, `SpellingBeeGuessResult` 추가.
- **`errors.ts`**: `TOO_SHORT`, `MISSING_CENTER`, `INVALID_LETTERS`, `ALREADY_FOUND`, `NOT_A_WORD` ErrorCode 추가.
- **`routes.ts`**: `/api/spellingbee` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: 점수 기반이므로 `player_rankings` 뷰의 `bestAttempts` 대신 `bestScore` 컬럼 추가 고려 (또는 별도 뷰).

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. 대용량 단어 목록 확보 및 `spellingbee/words.ts` 작성
2. `spellingbee/letterSets.ts` — 검증된 letter set 100개 이상 작성
3. `types.ts` / `constants.ts` / `errors.ts` 업데이트
4. `spellingbee/letterSet.ts` — 선정/검증 로직
5. `spellingbee/spellingbee.service.ts` 구현
6. `spellingbee/spellingbee.router.ts` 구현 (finish 엔드포인트 포함)
7. `routes.ts`에 등록

### Phase 2 — 프론트엔드
8. `api.ts`에 spellingbee API 함수 추가
9. `features/spellingbee/store.ts` 구현
10. `components/HoneycombPanel.tsx` 구현 (SVG 육각형)
11. `components/ScorePanel.tsx`, `FoundWordsList.tsx` 구현
12. `pages/SpellingBeePage.tsx` + `features/spellingbee/components/SpellingBeeGame.tsx`
13. `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
14. 단위 테스트 (service + scoreWord + letterSet)
15. 통합 테스트 (API 엔드포인트)
16. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/spellingbee.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `createGame()` | validWords 비어있지 않음, maxScore > 0 |
| `scoreWord()` 4글자 | 1점 반환 |
| `scoreWord()` 5글자 | 5점 반환 |
| `scoreWord()` 판그램 | 글자수 + 7 반환 |
| `submitGuess()` 정답 | foundWords에 추가, totalScore 증가 |
| `submitGuess()` 중앙 글자 없음 | AppError(MISSING_CENTER) |
| `submitGuess()` 이미 찾은 단어 | AppError(ALREADY_FOUND) |
| `submitGuess()` 유효하지 않은 단어 | AppError(NOT_A_WORD) |
| `computeLevel()` | 점수 비율에 따른 올바른 레벨 반환 |

### 통합 테스트 (`tests/integration/spellingbee.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | centerLetter, outerLetters, maxScore 반환 |
| `POST /:id/guess` 유효 단어 | score, totalScore 증가 |
| `POST /:id/guess` 판그램 | isPangram=true |
| `POST /:id/guess` 중복 | 400 ALREADY_FOUND |
| `POST /:id/finish` | pangrams 공개, isActive=false |

### E2E 테스트 (`tests/e2e/spellingbee.spec.ts`)

```
1. /spellingbee 이동 → 허니콤 패널 표시 확인
2. 중앙 글자 포함 유효 단어 입력 → 점수 증가 확인
3. 중앙 글자 미포함 단어 → 오류 메시지 확인
4. "게임 종료" 클릭 → 최종 점수 + 발견 단어 요약 확인
```
