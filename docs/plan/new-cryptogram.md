# Cryptogram 구현 계획

## 1. 게임 개요 (Overview)

**한 줄 설명**: 알파벳이 다른 알파벳으로 치환된 암호문을 해독하는 퍼즐 게임.

**컨셉**:
- 치환 암호(Substitution Cipher): 알파벳 A-Z가 서로 다른 알파벳으로 1:1 치환된다.
- 유명한 명언이나 문장이 암호화된 형태로 제시된다.
- 플레이어는 언어 패턴과 추론을 통해 각 암호 글자가 어떤 원래 글자인지 찾아낸다.
- 빈칸 채우기 방식으로 진행하며 힌트로 글자 1개를 공개할 수 있다.
- 오류 확인 기능으로 현재 잘못 입력된 매핑을 찾을 수 있다.

**플레이 흐름**:
1. 서버가 명언을 치환 암호화해 암호문 제공
2. 플레이어가 암호 글자와 원래 글자 쌍을 입력 (`A=T`)
3. 매핑이 쌓이면서 암호문 아래 해독된 글자들이 표시됨
4. 힌트 요청 시 1개 글자의 정답 매핑 공개
5. 오류 확인 시 틀린 매핑 표시 (잘못된 글자 빨간색 강조)
6. 모든 글자가 올바르게 해독되면 완성

---

## 2. 게임 규칙 (Rules)

| 항목 | 내용 |
|------|------|
| 암호 방식 | 단순 치환 암호 (각 알파벳 → 고유 알파벳 1:1 매핑) |
| 암호 대상 | 알파벳만 치환 (공백, 구두점은 그대로 표시) |
| 입력 형식 | `A=T` (암호 글자 = 원래 글자) |
| 중복 매핑 | 같은 암호 글자에 다른 글자 재매핑 가능 (이전 매핑 덮어쓰기) |
| 힌트 | 최대 3회 (1글자 매핑 공개) |
| 오류 확인 | 횟수 제한 없음 (현재 틀린 매핑 강조) |
| 제한 시간 | 없음 |
| 승리 조건 | 모든 암호 글자가 올바르게 매핑됨 |

**특이 케이스**:
- 같은 원래 글자를 두 암호 글자에 할당하면 오류(INVALID_MAPPING) — 1:1 대응이어야 함.
- 공백, 구두점(`.`, `,`, `!`, `?`, `'`)은 암호화하지 않고 그대로 표시.
- 암호문에서 사용되지 않는 알파벳은 매핑 불필요.

---

## 3. 백엔드 설계

### 3-1. 타입/상수 변경 (`src/shared/`)

**`types.ts`** — `GameType` 유니온 확장 및 인터페이스 추가:
```typescript
export type GameType = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'connections' | 'wordladder' | 'boggle' | 'wordsearch' | 'cryptogram';

export interface CryptogramState {
  cipherText: string;                      // 암호화된 텍스트 (공개)
  plainText: string;                       // 원래 텍스트 (비공개)
  cipherToPlain: Record<string, string>;   // 정답 매핑 (서버만 보유)
  playerMapping: Record<string, string>;   // 플레이어의 현재 매핑
  revealedLetters: string[];               // 힌트로 공개된 암호 글자 목록
  hintCount: number;                       // 남은 힌트 횟수
  maxHints: number;
  uniqueCipherLetters: string[];           // 암호문에 등장하는 고유 알파벳
}

export interface CryptogramGuessResult {
  cipherLetter: string;
  plainLetter: string;
  isCorrect: boolean;                      // 해당 매핑이 정답인지 (check 시에만)
  filledCount: number;                     // 현재 매핑된 암호 글자 수
  totalCount: number;                      // 전체 고유 암호 글자 수
  isSolved: boolean;
}
```

**`constants.ts`** — 상수 추가:
```typescript
export const CRYPTOGRAM = {
  MAX_HINTS: 3,
} as const;
```

### 3-2. 암호화 로직 (`src/server/games/cryptogram/cipher.ts`)

```typescript
// 랜덤 치환 암호 생성
function generateCipher(): Record<string, string> {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const shuffled = shuffle([...alphabet]);
  const cipher: Record<string, string> = {};
  // plainLetter → cipherLetter (암호화 방향)
  alphabet.forEach((plain, i) => { cipher[plain] = shuffled[i]; });
  // 자기 자신에게 매핑되지 않도록 검증
  // 모든 plain → plain 케이스 수정
  return ensureNoFixedPoints(cipher, alphabet, shuffled);
}

// 텍스트 암호화
function encrypt(text: string, cipherMap: Record<string, string>): string {
  return text.toUpperCase().split('').map(c =>
    /[A-Z]/.test(c) ? cipherMap[c] : c
  ).join('');
}

// 역방향 매핑 생성 (cipherLetter → plainLetter)
function invertCipher(cipher: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(cipher).map(([plain, enc]) => [enc, plain]));
}
```

### 3-3. 서비스 (`src/server/games/cryptogram/cryptogram.service.ts`)

```typescript
export const cryptogramService: GameModule = {
  gameType: 'cryptogram',

  createGame(): GameSession {
    const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    const cipher = generateCipher();
    const cipherText = encrypt(quote.text, cipher);
    const cipherToPlain = invertCipher(cipher);  // cipherLetter → plainLetter
    const uniqueCipherLetters = [...new Set(cipherText.split('').filter(c => /[A-Z]/.test(c)))].sort();

    return {
      id: randomUUID(),
      gameType: 'cryptogram',
      isActive: true, isWon: false, attempts: 0,
      state: {
        cipherText,
        plainText: quote.text.toUpperCase(),
        cipherToPlain,
        playerMapping: {},
        revealedLetters: [],
        hintCount: CRYPTOGRAM.MAX_HINTS,
        maxHints: CRYPTOGRAM.MAX_HINTS,
        uniqueCipherLetters,
      } as CryptogramState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session, input): GuessResult {
    const state = session.state as CryptogramState;
    // input: "A=T" 형식
    const match = input.match(/^([A-Z])=([A-Z])$/i);
    if (!match) throw new AppError('INVALID_INPUT', '형식: "A=T" (암호글자=원래글자)');

    const cipherLetter = match[1].toUpperCase();
    const plainLetter = match[2].toUpperCase();

    if (!state.uniqueCipherLetters.includes(cipherLetter))
      throw new AppError('INVALID_MAPPING', '암호문에 없는 글자입니다');

    // 같은 plainLetter를 다른 암호 글자에 이미 확정(힌트)으로 매핑했는지 확인
    const conflictRevealed = state.revealedLetters.find(cl =>
      cl !== cipherLetter && state.cipherToPlain[cl] === plainLetter
    );
    if (conflictRevealed)
      throw new AppError('INVALID_MAPPING', `'${plainLetter}'는 이미 다른 글자에 할당되었습니다`);

    state.playerMapping[cipherLetter] = plainLetter;
    session.attempts++;

    // 모든 고유 암호 글자가 매핑되었고 모두 정답인지 확인
    const isSolved = state.uniqueCipherLetters.every(cl =>
      state.playerMapping[cl] === state.cipherToPlain[cl]
    );

    if (isSolved) { session.isActive = false; session.isWon = true; }

    const filledCount = Object.keys(state.playerMapping).length;

    return {
      attempt: session.attempts,
      input,
      result: { cipherLetter, plainLetter,
                isCorrect: state.cipherToPlain[cipherLetter] === plainLetter,
                filledCount, totalCount: state.uniqueCipherLetters.length, isSolved },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session, _guesses) {
    const state = session.state as CryptogramState;
    return {
      id: session.id, gameType: 'cryptogram',
      isActive: session.isActive, isWon: session.isWon,
      attempts: session.attempts,
      cipherText: state.cipherText,
      playerMapping: state.playerMapping,
      revealedLetters: state.revealedLetters,
      hintCount: state.hintCount,
      uniqueCipherLetters: state.uniqueCipherLetters,
      filledCount: Object.keys(state.playerMapping).length,
      totalCount: state.uniqueCipherLetters.length,
      // 게임 종료 시 정답 공개
      solution: !session.isActive ? state.plainText : undefined,
    };
  },
};
```

### 3-4. 레포지토리 (`src/server/games/cryptogram/cryptogram.repository.ts`)

```typescript
import { GameRepository } from '../GameRepository.js';
export const cryptogramRepository = new GameRepository();
```

### 3-5. 커스텀 라우터 (`src/server/games/cryptogram/cryptogram.router.ts`)

```typescript
// POST /:gameId/hint — 글자 1개 정답 매핑 공개
router.post('/:gameId/hint', asyncHandler(async (req, res) => {
  const state = session.state as CryptogramState;
  if (state.hintCount <= 0) throw new AppError('NO_HINTS_LEFT', '힌트를 모두 사용했습니다', 409);

  const unresolved = state.uniqueCipherLetters.filter(cl =>
    !state.revealedLetters.includes(cl) &&
    state.playerMapping[cl] !== state.cipherToPlain[cl]
  );
  if (unresolved.length === 0) throw new AppError('GAME_ALREADY_ENDED', '모두 해독되었습니다', 409);

  const hintCipher = unresolved[Math.floor(Math.random() * unresolved.length)];
  const hintPlain = state.cipherToPlain[hintCipher];
  state.playerMapping[hintCipher] = hintPlain;
  state.revealedLetters.push(hintCipher);
  state.hintCount--;
  repository.save(session);

  res.json({ success: true, data: { cipherLetter: hintCipher, plainLetter: hintPlain, hintCount: state.hintCount },
             timestamp: new Date().toISOString() });
}));

// POST /:gameId/check — 현재 오류 매핑 확인
router.post('/:gameId/check', asyncHandler(async (req, res) => {
  const state = session.state as CryptogramState;
  const errors: string[] = [];
  for (const [cipher, plain] of Object.entries(state.playerMapping)) {
    if (state.cipherToPlain[cipher] !== plain) errors.push(cipher);
  }
  res.json({ success: true, data: { errorLetters: errors }, timestamp: new Date().toISOString() });
}));
```

### 3-6. API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| `POST` | `/api/cryptogram/start` | 새 게임 시작 (암호문 반환) |
| `POST` | `/api/cryptogram/:id/guess` | 매핑 제출 (`A=T`) |
| `POST` | `/api/cryptogram/:id/hint` | 힌트 요청 (1글자 정답 공개) |
| `POST` | `/api/cryptogram/:id/check` | 오류 확인 (틀린 매핑 목록 반환) |
| `GET`  | `/api/cryptogram/:id` | 현재 상태 조회 |

---

## 4. 프론트엔드 설계

### 4-1. Zustand 스토어 (`src/client/features/cryptogram/store.ts`)

```typescript
interface CryptogramStore {
  game: CryptogramGame | null;
  selectedCipherLetter: string | null;   // 현재 선택된 암호 글자
  errorLetters: string[];                // 오류 확인 결과
  isLoading: boolean;
  error: string | null;
  startGame: () => Promise<void>;
  selectCipherLetter: (letter: string) => void;
  submitMapping: (plainLetter: string) => Promise<void>;
  requestHint: () => Promise<void>;
  checkErrors: () => Promise<void>;
  reset: () => void;
}
```

### 4-2. 컴포넌트 트리

```
CryptogramPage
└── CryptogramGame
    ├── QuoteDisplay          # 암호문 + 해독 칸 표시
    │   └── CipherWord × N   # 단어별 분리
    │       └── CipherChar × M  # 글자별: 암호 글자 + 입력 칸
    ├── AlphabetKeyboard      # A-Z 버튼 (매핑 현황 + 선택)
    │   └── LetterKey × 26   # 각 키에 현재 매핑 표시
    ├── ActionRow             # Hint / Check / Clear 버튼
    ├── HintCounter           # "힌트 N회 남음"
    └── ResultOverlay         # 완성 시 원본 명언 + 출처 표시
```

### 4-3. UI/UX 핵심 요소

- **QuoteDisplay**: 각 글자를 세로 2줄 구조로 표시.
  - 위 줄: 암호 글자 (크고 굵게)
  - 아래 줄: 해독된 글자 입력 칸 (플레이어가 채움)
  - 공백/구두점은 그대로 표시, 입력 칸 없음.
  - 힌트 공개된 글자: 초록색 배경.
  - 오류 확인 후 틀린 글자: 빨간색 배경.
  - 올바르게 매핑된 글자: 회색 배경.
- **AlphabetKeyboard**: QWERTY 또는 A-Z 순 배열.
  - 각 키에 현재 해당 암호 글자에 할당된 원래 글자 표시.
  - 힌트 공개된 키: 초록색, 이미 사용된 원래 글자: 비활성화.
  - 클릭 시 선택된 암호 글자에 매핑 적용.
- **선택 흐름**: 암호 글자 클릭 → 선택 상태 → 키보드에서 원래 글자 클릭 → 매핑 적용.
  - 또는 키보드에서 직접 타이핑으로도 입력 가능.
- **Check 버튼**: 오류 글자들을 1초간 빨간색으로 강조, 이후 원래 색으로 복귀.
- **ResultOverlay**: 원본 명언 전체 + 출처(저자명) 표시.

---

## 5. 단어 데이터 전략

**`src/server/games/cryptogram/quotes.ts`** 신규 파일:
- 유명 명언 50개 이상 하드코딩.
- 각 명언 구조:
  ```typescript
  interface Quote {
    text: string;       // 원문 (알파벳 + 공백 + 기본 구두점만)
    author: string;     // 저자
    source?: string;    // 출처 (선택)
  }
  ```
- 예시:
  ```typescript
  { text: "Be the change you wish to see in the world.", author: "Mahatma Gandhi" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "In the middle of every difficulty lies opportunity.", author: "Albert Einstein" },
  ```
- 명언 길이: 30~100자 (너무 짧으면 쉽고, 너무 길면 화면 초과).
- 명언 텍스트 내 알파벳 종류: 최소 10개 이상의 서로 다른 알파벳 포함 권장.

---

## 6. DB/타입 변경사항

- **`GameType` 유니온**: `'cryptogram'` 추가.
- **`constants.ts`**: `CRYPTOGRAM` 상수 추가.
- **`types.ts`**: `CryptogramState`, `CryptogramGuessResult` 추가.
- **`errors.ts`**: `INVALID_MAPPING`(중복/충돌 매핑) ErrorCode 추가.
- **`routes.ts`**: `/api/cryptogram` 등록.
- **DB 스키마**: 변경 없음.
- **랭킹**: `attempts` = 매핑 시도 횟수, `isWon`으로 완성 여부 구분.

---

## 7. 구현 단계

### Phase 1 — 백엔드 핵심
1. `types.ts` / `constants.ts` / `errors.ts` 업데이트
2. `cryptogram/quotes.ts` — 명언 50개 이상 작성
3. `cryptogram/cipher.ts` — `generateCipher`, `encrypt`, `invertCipher` 유틸리티
4. `cryptogram/cryptogram.service.ts` 구현
5. `cryptogram/cryptogram.repository.ts` — `new GameRepository()` 인스턴스 생성
6. `cryptogram/cryptogram.router.ts` 구현 (hint, check 엔드포인트 포함)
7. `routes.ts`에 `/api/cryptogram` 등록

### Phase 2 — 프론트엔드
7. `api.ts`에 `CryptogramGame` 인터페이스 + `api.cryptogram` 객체 추가
8. `features/cryptogram/store.ts` 구현 (선택 상태, 매핑 관리)
9. `components/CipherDisplay.tsx`, `AlphabetKeyboard.tsx` 구현
10. `features/cryptogram/components/CryptogramGame.tsx` 구현
11. `pages/CryptogramPage.tsx` + `CryptogramPage.module.css` + `App.tsx` 라우트 + `HomePage` 카드 추가

### Phase 3 — 테스트
12. 단위 테스트 (cipher 생성, encrypt, service)
13. 통합 테스트 — 파일 상단에 `setDbPath(':memory:')` 먼저 호출 후 앱 import
14. E2E 테스트

---

## 8. 테스트 전략

### 단위 테스트 (`tests/unit/cryptogram.service.test.ts`)

| 테스트 케이스 | 검증 내용 |
|-------------|---------|
| `generateCipher()` | 26글자 1:1 매핑, 자기 자신에 매핑 없음 |
| `encrypt()` | 알파벳만 치환, 공백/구두점 보존 |
| `invertCipher()` | 역방향 매핑 정확성 |
| `createGame()` | cipherText ≠ plainText, uniqueCipherLetters 비어있지 않음 |
| `submitGuess()` 올바른 매핑 | playerMapping 업데이트 |
| `submitGuess()` 모든 올바른 매핑 | isSolved=true, isWon=true |
| `submitGuess()` 잘못된 형식 | AppError(INVALID_INPUT) |
| `submitGuess()` 충돌 매핑 | AppError(INVALID_MAPPING) |
| 힌트 요청 | revealedLetters 추가, hintCount 감소 |
| 힌트 0회 | AppError(NO_HINTS_LEFT) |
| 오류 확인 | 틀린 암호 글자 목록 반환 |

### 통합 테스트 (`tests/integration/cryptogram.test.ts`)

| 시나리오 | 검증 |
|---------|------|
| `POST /start` → 201 | cipherText, uniqueCipherLetters, hintCount=3 반환 |
| `POST /:id/guess` 올바른 매핑 | playerMapping 업데이트 확인 |
| `POST /:id/guess` 모든 매핑 완성 | isSolved=true |
| `POST /:id/hint` | cipherLetter, plainLetter 반환, hintCount 감소 |
| `POST /:id/check` | errorLetters 배열 반환 |
| `GET /:id` | playerMapping, revealedLetters 반환 |

### E2E 테스트 (`tests/e2e/cryptogram.spec.ts`)

```
1. /cryptogram 이동 → 암호문 + 빈 입력 칸 표시 확인
2. 암호 글자 클릭 → 선택 상태 강조 확인
3. 원래 글자 입력 → 해당 위치 모두 채워짐 확인
4. 오류 확인 버튼 → 틀린 글자 빨간색 강조 확인
5. 힌트 버튼 → 1글자 자동 채워짐 + 초록색 확인
6. 모든 글자 해독 → 승리 오버레이 + 원문 표시 확인
```
