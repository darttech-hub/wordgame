# Word Games Platform - 설계문서

**최초 작성**: 2026-03-03
**최종 업데이트**: 2026-03-06
**프로젝트**: Word Games Platform (12종 게임 + 플레이어 랭킹)
**기술 스택**: Express 4 + React 19 + TypeScript 5.7 strict + SQLite

---

## 1. 프로젝트 개요

12종 워드 게임을 제공하는 풀스택 웹 애플리케이션.
게임 모듈 플러그인 패턴으로 설계되어 새 게임 추가 비용이 최소화되며,
플레이어 로그인과 게임별 랭킹 시스템을 포함한다.

### 1.1 구현 완료 게임

| 게임 | 경로 | 핵심 규칙 |
|------|------|----------|
| 숫자야구 | `/baseball` | 3자리 숫자 추리, 스트라이크/볼, 무제한 시도 |
| Wordle | `/wordle` | 5글자 영단어, 6회 시도, correct/present/absent |
| Hangman | `/hangman` | 글자 맞추기, 오답 6회 패배, 카테고리별 단어 |
| Mini Crossword | `/crossword` | 5×5 격자, 가로/세로 단서, 힌트 3회 |
| Spelling Bee | `/spellingbee` | 7글자로 단어 만들기, 중앙 글자 필수, 판그램 보너스 |
| Word Chain | `/wordchain` | 끝말잇기, 30초 제한, 체인 길이 기록 |
| Connections | `/connections` | 16단어를 4그룹으로 분류, One Away 피드백, 4회 시도 |
| Word Ladder | `/wordladder` | 한 글자씩 변환, BFS 최적 경로, 단계 수 기록 |
| Boggle | `/boggle` | 4×4 격자 단어 찾기, 3분 타이머, DFS 경로 검증 |
| Word Search | `/wordsearch` | 15×15 격자, 8방향 탐색, 테마별, 힌트 기능 |
| Cryptogram | `/cryptogram` | 치환 암호 해독, 명언 50+, 오류 확인 기능 |
| Letterboxed | `/letterboxed` | 4면 12글자, 연속 같은 면 금지, 모든 글자 사용 |

### 1.2 기술 스택

| 영역 | 기술 | 비고 |
|------|------|------|
| 런타임 | Node.js + tsx | TypeScript 직접 실행 |
| API | Express 4 | REST API |
| DB | better-sqlite3 | 영속 저장, WAL 모드 |
| 프론트엔드 | React 19 + React Router v7 | SPA 라우팅 |
| 상태관리 | Zustand 5 | 경량 스토어 |
| 스타일링 | CSS Modules | 컴포넌트 스코프 |
| 애니메이션 | framer-motion 12 | 게임 인터랙션 |
| 빌드 | Vite 6 | HMR, 빠른 빌드 |
| 단위/통합 테스트 | Vitest 3 | 294/294 통과 |
| E2E 테스트 | Playwright | 게임별 핵심 시나리오 |
| 언어 | TypeScript 5.7 strict | 엔드투엔드 타입 안정성 |

---

## 2. 아키텍처

### 2.1 디렉토리 구조

```
word_game/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
│
├── src/
│   ├── shared/                          # 공유 레이어 (서버·클라이언트 공통)
│   │   ├── types.ts                     # 모든 타입 정의 (GameType, State, GuessResult 등)
│   │   ├── constants.ts                 # 게임 상수 (WORDLE, SPELLINGBEE, BOGGLE 등)
│   │   └── errors.ts                    # AppError 클래스 + ErrorCode + ERROR_STATUS 맵
│   │
│   ├── server/                          # 백엔드
│   │   ├── index.ts                     # 서버 엔트리포인트 (port 3000)
│   │   ├── app.ts                       # Express 앱 설정 (미들웨어 조합)
│   │   ├── db.ts                        # SQLite 초기화 + 자동 마이그레이션
│   │   ├── routes.ts                    # 라우트 등록 (게임 모듈 조합)
│   │   │
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts          # 글로벌 AppError → JSON 변환
│   │   │   ├── cors.ts                  # CORS 설정 (dev: 5173, prod: same-origin)
│   │   │   └── asyncHandler.ts          # async 라우터 에러 전파 래퍼
│   │   │
│   │   ├── games/                       # 게임 모듈 (플러그인 패턴)
│   │   │   ├── GameRepository.ts        # 공통 CRUD + getStats (모든 게임 공유)
│   │   │   ├── createGameRouter.ts      # 라우터 팩토리 (start/guess/get 자동 생성)
│   │   │   ├── baseball/
│   │   │   │   ├── baseball.service.ts
│   │   │   │   ├── baseball.repository.ts
│   │   │   │   └── baseball.router.ts
│   │   │   ├── wordle/
│   │   │   │   ├── words.ts             # WORD_LIST(580+), WORD_SET
│   │   │   │   ├── wordle.service.ts
│   │   │   │   ├── wordle.repository.ts
│   │   │   │   └── wordle.router.ts
│   │   │   ├── hangman/
│   │   │   │   ├── words.ts             # CATEGORY_WORDS (카테고리별 단어)
│   │   │   │   ├── hangman.service.ts
│   │   │   │   ├── hangman.repository.ts
│   │   │   │   └── hangman.router.ts
│   │   │   ├── crossword/
│   │   │   │   ├── puzzles.ts           # 20개 큐레이션 퍼즐 (Easy 10 + Medium 10)
│   │   │   │   ├── crossword.service.ts
│   │   │   │   ├── crossword.repository.ts
│   │   │   │   └── crossword.router.ts  # + check/hint 커스텀 엔드포인트
│   │   │   ├── spellingbee/
│   │   │   │   ├── words.ts             # 대용량 단어 목록
│   │   │   │   ├── letterSets.ts        # 100+ 큐레이션 letter set
│   │   │   │   ├── spellingbee.service.ts
│   │   │   │   ├── spellingbee.repository.ts
│   │   │   │   └── spellingbee.router.ts  # + finish 커스텀 엔드포인트
│   │   │   ├── wordchain/
│   │   │   │   ├── words.ts             # 5,000+ 단어
│   │   │   │   ├── wordchain.service.ts
│   │   │   │   ├── wordchain.repository.ts
│   │   │   │   └── wordchain.router.ts  # + giveup 커스텀 엔드포인트
│   │   │   ├── connections/
│   │   │   │   ├── puzzles.ts           # 큐레이션 퍼즐 세트
│   │   │   │   ├── connections.service.ts
│   │   │   │   ├── connections.repository.ts
│   │   │   │   └── connections.router.ts
│   │   │   ├── wordladder/
│   │   │   │   ├── words.ts             # 사전 단어 + BFS 경로 탐색
│   │   │   │   ├── wordladder.service.ts
│   │   │   │   ├── wordladder.repository.ts
│   │   │   │   └── wordladder.router.ts
│   │   │   ├── boggle/
│   │   │   │   ├── words.ts             # 사전 (DFS 유효 단어 계산용)
│   │   │   │   ├── boggle.service.ts
│   │   │   │   ├── boggle.repository.ts
│   │   │   │   └── boggle.router.ts     # + finish 커스텀 엔드포인트
│   │   │   ├── wordsearch/
│   │   │   │   ├── puzzles.ts           # 테마별 단어 세트
│   │   │   │   ├── wordsearch.service.ts
│   │   │   │   ├── wordsearch.repository.ts
│   │   │   │   └── wordsearch.router.ts # + hint 커스텀 엔드포인트
│   │   │   ├── cryptogram/
│   │   │   │   ├── quotes.ts            # 명언 50+
│   │   │   │   ├── cryptogram.service.ts
│   │   │   │   ├── cryptogram.repository.ts
│   │   │   │   └── cryptogram.router.ts # + hint/check 커스텀 엔드포인트
│   │   │   └── letterboxed/
│   │   │       ├── puzzles.ts           # 4면 12글자 퍼즐
│   │   │       ├── letterboxed.service.ts
│   │   │       ├── letterboxed.repository.ts
│   │   │       └── letterboxed.router.ts  # + reset 커스텀 엔드포인트
│   │   │
│   │   └── players/
│   │       ├── player.repository.ts     # players 테이블 CRUD + getRankings
│   │       └── player.router.ts         # POST /players, GET /rankings/:gameType
│   │
│   └── client/                          # 프론트엔드
│       ├── main.tsx                     # React 엔트리포인트
│       ├── App.tsx                      # React Router v7 라우트 설정
│       │
│       ├── pages/
│       │   ├── HomePage.tsx             # 게임 선택 카드 그리드
│       │   ├── BaseballPage.tsx
│       │   ├── WordlePage.tsx
│       │   ├── HangmanPage.tsx
│       │   ├── CrosswordPage.tsx
│       │   ├── SpellingBeePage.tsx
│       │   ├── WordChainPage.tsx
│       │   ├── ConnectionsPage.tsx
│       │   ├── WordLadderPage.tsx
│       │   ├── BogglePage.tsx
│       │   ├── WordSearchPage.tsx
│       │   ├── CryptogramPage.tsx
│       │   ├── LetterboxedPage.tsx
│       │   └── RankingPage.tsx          # 게임별 탭 랭킹 테이블
│       │
│       ├── features/                    # 게임별 기능 모듈
│       │   ├── baseball/                # store.ts + components/
│       │   ├── wordle/                  # store.ts + WordleGrid + WordleKeyboard
│       │   ├── hangman/                 # store.ts + HangmanFigure (SVG 애니메이션)
│       │   ├── crossword/               # store.ts + CrosswordGrid + CluePanel
│       │   ├── spellingbee/             # store.ts + HoneycombPanel + ScorePanel
│       │   ├── wordchain/               # store.ts + TimerRing + ChainDisplay
│       │   ├── connections/             # store.ts + ConnectionsGrid
│       │   ├── wordladder/              # store.ts + LadderDisplay
│       │   ├── boggle/                  # store.ts + BoggleGrid + TimerDisplay
│       │   ├── wordsearch/              # store.ts + WordSearchGrid
│       │   ├── cryptogram/              # store.ts + CryptogramDisplay
│       │   ├── letterboxed/             # store.ts + LetterboxedBoard
│       │   └── player/                  # store.ts (localStorage 영속화)
│       │
│       ├── components/                  # 공유 UI 컴포넌트
│       │   ├── Layout.tsx               # 네비게이션 + 플레이어 이름 + 랭킹 링크
│       │   ├── GameCard.tsx             # 홈 화면 게임 카드
│       │   ├── LoginModal.tsx           # 최초 접속 시 이름 입력 모달 (ESC 불가)
│       │   └── SoundToggle.tsx
│       │
│       └── lib/
│           └── api.ts                   # 타입 안전 fetch 래퍼 + ApiError 클래스
│
├── tests/
│   ├── unit/                            # Vitest 단위 테스트 (서비스 로직)
│   │   ├── baseball.service.test.ts
│   │   ├── wordle.service.test.ts
│   │   ├── hangman.service.test.ts
│   │   ├── crossword.service.test.ts
│   │   ├── spellingbee.service.test.ts
│   │   ├── wordchain.service.test.ts
│   │   ├── connections.service.test.ts
│   │   ├── wordladder.service.test.ts
│   │   ├── boggle.service.test.ts
│   │   ├── wordsearch.service.test.ts
│   │   ├── cryptogram.service.test.ts
│   │   └── letterboxed.service.test.ts
│   ├── integration/                     # supertest + in-memory SQLite
│   │   ├── baseball.test.ts
│   │   ├── wordle.test.ts
│   │   ├── hangman.test.ts
│   │   ├── crossword.test.ts
│   │   ├── spellingbee.test.ts
│   │   ├── wordchain.test.ts
│   │   ├── connections.test.ts
│   │   ├── wordladder.test.ts
│   │   ├── boggle.test.ts
│   │   ├── wordsearch.test.ts
│   │   ├── cryptogram.test.ts
│   │   └── letterboxed.test.ts
│   └── e2e/                             # Playwright (dev 서버 자동 기동)
│       ├── baseball.spec.ts
│       ├── wordle.spec.ts
│       └── hangman.spec.ts
│
├── docs/
│   ├── REBUILD_DESIGN.md                # 이 문서
│   └── ADD_GAME_GUIDE.md                # 새 게임 추가 체크리스트
│
└── data/
    └── games.db                         # SQLite DB 파일 (gitignore)
```

### 2.2 레이어 구조

```
Client (React)  <-->  Express API  <-->  GameModule  <-->  GameRepository  <-->  SQLite
     |                  |                 |                  |
     +-- pages/          +-- middleware/   +-- createGame()   +-- save()
     +-- features/       +-- routes.ts    +-- submitGuess()  +-- findById()
     +-- components/     +-- players/     +-- getPublicView()+-- getStats()
     +-- lib/api.ts
```

---

## 3. 데이터 모델

### 3.1 SQLite 스키마

```sql
-- 플레이어
CREATE TABLE IF NOT EXISTS players (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 게임 세션
-- game_type에 CHECK 제약 없음 — 타입 안전성은 TypeScript가 보장
-- (과거 버전 DB는 자동 마이그레이션으로 CHECK 제약 제거됨)
CREATE TABLE IF NOT EXISTS games (
  id          TEXT PRIMARY KEY,
  game_type   TEXT NOT NULL,
  state       TEXT NOT NULL,   -- JSON (게임별 상태)
  is_active   INTEGER NOT NULL DEFAULT 1,
  is_won      INTEGER NOT NULL DEFAULT 0,
  attempts    INTEGER NOT NULL DEFAULT 0,
  player_id   TEXT REFERENCES players(id),  -- NULL 허용 (비로그인 플레이)
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 추측 이력
CREATE TABLE IF NOT EXISTS guesses (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id     TEXT NOT NULL REFERENCES games(id),
  attempt     INTEGER NOT NULL,
  input       TEXT NOT NULL,
  result      TEXT NOT NULL,   -- JSON (GuessResult.result)
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 뷰: 전체 통계
CREATE VIEW IF NOT EXISTS game_stats AS
SELECT
  game_type,
  COUNT(*) as total_games,
  SUM(CASE WHEN is_won = 1 THEN 1 ELSE 0 END) as won_games,
  ROUND(AVG(CASE WHEN is_won = 1 THEN attempts END), 1) as avg_attempts,
  MIN(CASE WHEN is_won = 1 THEN attempts END) as best_attempts,
  ROUND(SUM(CASE WHEN is_won = 1 THEN 1.0 ELSE 0 END) / COUNT(*) * 100, 1) as win_rate
FROM games WHERE is_active = 0
GROUP BY game_type;

-- 뷰: 플레이어별 랭킹
CREATE VIEW IF NOT EXISTS player_rankings AS
SELECT
  p.id AS player_id, p.name AS player_name, g.game_type,
  COUNT(*) AS total_games,
  SUM(CASE WHEN g.is_won = 1 THEN 1 ELSE 0 END) AS won_games,
  ROUND(SUM(CASE WHEN g.is_won = 1 THEN 1.0 ELSE 0 END) / COUNT(*) * 100, 1) AS win_rate,
  ROUND(AVG(CASE WHEN g.is_won = 1 THEN g.attempts END), 1) AS avg_attempts,
  MIN(CASE WHEN g.is_won = 1 THEN g.attempts END) AS best_attempts
FROM players p
JOIN games g ON g.player_id = p.id
WHERE g.is_active = 0
GROUP BY p.id, g.game_type;
```

### 3.2 게임별 state JSON 구조

**숫자야구:**
```json
{ "answer": [1, 2, 3] }
```

**Wordle:**
```json
{ "answer": "CRANE", "wordLength": 5, "maxAttempts": 6 }
```

**Hangman:**
```json
{ "word": "APPLE", "displayWord": ["A", "_", "_", "_", "E"], "category": "fruit",
  "maxWrong": 6, "wrongGuesses": [], "guessedLetters": ["A", "E"] }
```

**Mini Crossword:**
```json
{ "grid": [[...]], "clues": [...], "filledGrid": [[...]], "solvedClues": [],
  "checkCount": 0, "hintCount": 0, "maxHints": 3, "puzzleId": "...", "difficulty": "easy" }
```

**Spelling Bee:**
```json
{ "centerLetter": "T", "outerLetters": ["A","L","E","R","N","I"],
  "allLetters": [...], "validWords": [...], "foundWords": [],
  "totalScore": 0, "maxScore": 120, "pangrams": ["LATRINE"] }
```

**Word Chain:**
```json
{ "startWord": "CRANE", "lastWord": "CRANE", "usedWords": ["CRANE"],
  "chainLength": 0, "timeLimit": 30, "lastGuessAt": "..." }
```

**Connections:**
```json
{ "groups": [{ "label": "...", "color": "yellow", "words": [...], "solved": false }],
  "board": ["WORD1", ...], "attemptsLeft": 4, "solvedGroups": [] }
```

**Word Ladder:**
```json
{ "startWord": "COLD", "endWord": "WARM", "currentWord": "COLD",
  "path": ["COLD"], "optimalSteps": 4, "maxSteps": 8 }
```

**Boggle:**
```json
{ "grid": [["A","B","C","D"], ...], "foundWords": [], "score": 0,
  "timeLimit": 180, "startedAt": "...", "allValidWords": null }
```

**Word Search:**
```json
{ "grid": [[...]], "theme": "animals", "words": [...],
  "foundWords": [], "hintsUsed": 0, "maxHints": 3 }
```

**Cryptogram:**
```json
{ "cipherText": "...", "mapping": { "A": "", "B": "T", ... },
  "revealedLetters": [], "hintsUsed": 0, "maxHints": 5, "author": "..." }
```

**Letterboxed:**
```json
{ "sides": [["A","B","C"], ["D","E","F"], ["G","H","I"], ["J","K","L"]],
  "usedLetters": [], "words": [], "lastLetter": null }
```

---

## 4. API 설계

### 4.1 전체 엔드포인트

```
# 공통
GET    /health                              헬스 체크
GET    /api/stats                           게임 전체 통계

# 플레이어 / 랭킹
POST   /api/players                         플레이어 생성 또는 조회 (body: { name })
GET    /api/players/:id                     플레이어 정보
GET    /api/rankings/:gameType              게임별 랭킹 상위 20명

# 숫자야구
POST   /api/games/start                     새 게임 시작
POST   /api/games/:id/guess                 추측 제출
GET    /api/games/:id                       게임 상태 조회

# Wordle
POST   /api/wordle/start
POST   /api/wordle/:id/guess
GET    /api/wordle/:id

# Hangman
POST   /api/hangman/start
POST   /api/hangman/:id/guess
GET    /api/hangman/:id

# Mini Crossword
POST   /api/crossword/start                 body: { difficulty?, playerId? }
POST   /api/crossword/:id/guess             body: { input: "row,col,letter" }
POST   /api/crossword/:id/check             오류 칸 검사
POST   /api/crossword/:id/hint              body: { clueNumber, direction }
GET    /api/crossword/:id

# Spelling Bee
POST   /api/spellingbee/start
POST   /api/spellingbee/:id/guess           body: { input: "WORD" }
POST   /api/spellingbee/:id/finish          게임 종료 (pangrams 공개)
GET    /api/spellingbee/:id

# Word Chain
POST   /api/wordchain/start
POST   /api/wordchain/:id/guess             body: { input: "WORD" }
POST   /api/wordchain/:id/giveup            게임 포기
GET    /api/wordchain/:id                   상태 + 남은 시간

# Connections
POST   /api/connections/start
POST   /api/connections/:id/guess           body: { input: "WORD1,WORD2,WORD3,WORD4" }
GET    /api/connections/:id

# Word Ladder
POST   /api/wordladder/start
POST   /api/wordladder/:id/guess            body: { input: "WORD" }
GET    /api/wordladder/:id

# Boggle
POST   /api/boggle/start
POST   /api/boggle/:id/guess               body: { input: "WORD", path: [[r,c],...] }
POST   /api/boggle/:id/finish              게임 종료 (allValidWords 공개)
GET    /api/boggle/:id

# Word Search
POST   /api/wordsearch/start               body: { theme?, playerId? }
POST   /api/wordsearch/:id/guess           body: { input: "WORD", cells: [[r,c],...] }
POST   /api/wordsearch/:id/hint            힌트 (단어 하나 위치 공개)
GET    /api/wordsearch/:id

# Cryptogram
POST   /api/cryptogram/start
POST   /api/cryptogram/:id/guess           body: { input: "A=T" } (암호→평문 매핑)
POST   /api/cryptogram/:id/hint            글자 하나 공개
POST   /api/cryptogram/:id/check           오류 매핑 검사
GET    /api/cryptogram/:id

# Letterboxed
POST   /api/letterboxed/start
POST   /api/letterboxed/:id/guess          body: { input: "WORD" }
POST   /api/letterboxed/:id/reset          단어 입력 초기화
GET    /api/letterboxed/:id
```

### 4.2 응답 포맷

```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  timestamp: string;
}
```

### 4.3 주요 에러 코드

| 코드 | HTTP | 설명 |
|------|------|------|
| `INVALID_INPUT` | 400 | 입력 형식 오류 |
| `INVALID_WORD` | 400 | 유효하지 않은 단어 |
| `TOO_SHORT` | 400 | 최소 글자 수 미달 |
| `ALREADY_GUESSED` | 400 | 이미 추측한 글자 (Hangman) |
| `ALREADY_FOUND` | 400 | 이미 찾은 단어 (SpellingBee) |
| `ALREADY_USED` | 400 | 이미 사용한 단어 (WordChain) |
| `ALREADY_SOLVED` | 400 | 이미 맞힌 그룹 (Connections) |
| `MISSING_CENTER` | 400 | 중앙 글자 미포함 (SpellingBee) |
| `INVALID_LETTERS` | 400 | 허용되지 않는 글자 |
| `INVALID_CELL` | 400 | 유효하지 않은 셀 (Crossword) |
| `INVALID_CLUE` | 400 | 유효하지 않은 단서 (Crossword) |
| `INVALID_MAPPING` | 400 | 유효하지 않은 매핑 (Cryptogram) |
| `INVALID_SELECTION` | 400 | 유효하지 않은 선택 |
| `INVALID_PATH` | 400 | 유효하지 않은 경로 (Boggle) |
| `CHAIN_BROKEN` | 400 | 끝말잇기 규칙 위반 |
| `CHAIN_START_MISMATCH` | 400 | 단어 연결 시작 글자 불일치 (Letterboxed) |
| `SAME_SIDE` | 400 | 같은 면 연속 사용 금지 (Letterboxed) |
| `NOT_ONE_STEP` | 400 | 한 글자 초과 변경 (WordLadder) |
| `WRONG_COUNT` | 400 | 단어 수 오류 (Connections) |
| `GAME_NOT_FOUND` | 404 | 게임 ID 없음 |
| `PLAYER_NOT_FOUND` | 404 | 플레이어 ID 없음 |
| `TIME_OVER` | 409 | 제한 시간 초과 (WordChain) |
| `TIME_EXPIRED` | 409 | 시간 만료 (WordSearch, Boggle) |
| `GAME_ALREADY_ENDED` | 409 | 종료된 게임 |
| `NO_HINTS_LEFT` | 409 | 힌트 소진 |
| `INVALID_GAME_TYPE` | 400 | 랭킹 조회 시 유효하지 않은 게임 타입 |
| `INVALID_NAME` | 400 | 플레이어 이름 형식 오류 |
| `INTERNAL_ERROR` | 500 | 서버 오류 |

---

## 5. 핵심 설계 패턴

### 5.1 GameModule 인터페이스 (플러그인 패턴)

모든 게임이 동일한 인터페이스를 구현. 이 인터페이스만 구현하면 `createGameRouter`가 REST API를 자동 생성한다:

```typescript
// src/shared/types.ts
export interface GameModule {
  readonly gameType: GameType;
  createGame(options?: Record<string, unknown>): GameSession;
  submitGuess(session: GameSession, input: string): GuessResult;
  getPublicView(session: GameSession, guesses: GuessRow[]): Record<string, unknown>;
}

export interface GameSession {
  id: string;
  gameType: GameType;
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  state: unknown;          // 게임별 state — 서비스에서 as XxxState 캐스팅
  createdAt: string;
  updatedAt: string;
}
```

### 5.2 createGameRouter 팩토리

게임 모듈을 받아 공통 CRUD 라우트를 자동 생성. 커스텀 엔드포인트는 `ext` 라우터로 확장:

```typescript
// src/server/games/createGameRouter.ts
export function createGameRouter(
  module: GameModule,
  repository: GameRepository,
  ext?: Router,   // 커스텀 엔드포인트 (finish, giveup, hint, reset 등)
): Router {
  const router = Router();

  router.post('/start', asyncHandler(async (req, res) => {
    const { playerId, ...options } = req.body as Record<string, unknown>;
    const session = module.createGame(options);
    repository.save(session, playerId as string | undefined);
    res.status(201).json({ success: true, data: module.getPublicView(session, []), timestamp: now() });
  }));

  router.post('/:gameId/guess', asyncHandler(async (req, res) => {
    const session = repository.findById(req.params['gameId'] as string);
    if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
    if (!session.isActive) throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);
    const result = module.submitGuess(session, req.body.input as string);
    repository.save(session);
    res.json({ success: true, data: result, timestamp: now() });
  }));

  router.get('/:gameId', asyncHandler(async (req, res) => {
    const session = repository.findById(req.params['gameId'] as string);
    if (!session) throw new AppError('GAME_NOT_FOUND', '게임을 찾을 수 없습니다', 404);
    const guesses = repository.findGuesses(session.id);
    res.json({ success: true, data: module.getPublicView(session, guesses), timestamp: now() });
  }));

  if (ext) router.use(ext);
  return router;
}
```

커스텀 엔드포인트가 필요한 게임은 별도 `ext` 라우터를 만들어 전달한다:

```typescript
// 예: spellingbee.router.ts
const ext = Router();
ext.post('/:gameId/finish', asyncHandler(async (req, res) => { ... }));

export const spellingbeeRouter = createGameRouter(spellingbeeService, spellingbeeRepository, ext);
```

### 5.3 AppError + 글로벌 에러 핸들러

```typescript
// src/shared/errors.ts
export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public message: string,
    public statusCode: number = 400,
  ) { super(message); }
}

// src/server/middleware/errorHandler.ts
// AppError → { success: false, error: { code, message }, timestamp }
// 그 외 Error → 500 INTERNAL_ERROR
```

### 5.4 플레이어 / 랭킹

```typescript
// 플레이어는 이름으로 upsert (같은 이름 = 같은 플레이어)
// localStorage 키: word_game_player_id, word_game_player_name
// 게임 시작 시 body.playerId를 넘기면 games.player_id에 연결
// player_rankings 뷰에서 게임별 win_rate DESC, avg_attempts ASC 정렬

// 새 게임 추가 시 두 곳에 추가 필수:
// 1. src/server/players/player.router.ts — VALID_GAME_TYPES 배열
// 2. src/client/pages/RankingPage.tsx — GameTab 유니온 + TABS 배열
```

---

## 6. 게임 규칙 상세

### 6.1 숫자야구
- 정답: 0~9에서 중복 없는 3자리 숫자
- 스트라이크: 숫자·위치 모두 일치 / 볼: 숫자만 일치
- 3 스트라이크 = 승리 / 시도 제한 없음

### 6.2 Wordle
- 정답: 5글자 영단어 (WORD_LIST 580+에서 랜덤 선택)
- 판정: `correct`(위치+글자) / `present`(글자만) / `absent`(불일치)
- 최대 6회 시도 / 입력 단어는 WORD_LIST에 있어야 함

### 6.3 Hangman
- 카테고리별 단어에서 랜덤 선택
- 알파벳 1글자씩 추측 / 오답 6회 패배
- 오답 순서: head → body → L-arm → R-arm → L-leg → R-leg

### 6.4 Mini Crossword
- 5×5 격자, 가로/세로 단서
- input 형식: `"row,col,letter"` (예: `"0,0,A"`)
- 체크 기능(오류 칸 표시) + 힌트 3회
- 모든 칸 완성 시 승리

### 6.5 Spelling Bee
- 7글자(중앙 1 + 외곽 6), 큐레이션된 letter set에서 선택
- 4글자 이상, 중앙 글자 필수 포함
- 점수: 4글자=1점, 5글자=5점, N글자(N≥6)=N점, 판그램=+7보너스
- 레벨 9단계: Beginner → Genius (최대 점수 비율 기준)
- "게임 종료" 시 pangrams 공개

### 6.6 Word Chain (끝말잇기)
- 이전 단어의 마지막 글자 = 다음 단어의 첫 글자
- 3글자 이상, 단어당 30초 제한, 중복 단어 불가
- 체인 길이(단어 수)가 기록 / "포기" 시 즉시 종료
- 서버가 시작 단어 제시 (Q, X로 끝나는 단어 제외)

### 6.7 Connections
- 16개 단어를 공통 주제를 가진 4그룹(각 4개)으로 분류
- 그룹 난이도: Yellow(쉬움) → Green → Blue → Purple(어려움)
- 4개 선택 후 제출, One Away 피드백 (1개만 틀렸을 때 안내)
- 4회 시도 실패 시 패배

### 6.8 Word Ladder
- 시작 단어에서 목표 단어까지 한 글자씩 변환
- 매 단계: 기존 단어와 정확히 한 글자만 다른 유효한 단어 입력
- BFS로 최적 경로를 미리 계산, 최적 단계 수가 기록
- 최대 단계 수(optimalSteps × 2) 초과 시 패배

### 6.9 Boggle
- 4×4 격자에서 인접(8방향) 셀을 연결해 단어 찾기
- 같은 셀은 한 단어에 한 번만 사용 가능
- 3분 제한 / 단어 길이별 점수 (3자=1, 4자=1, 5자=2, 6자=3, 7자=5, 8자+=11)
- 게임 종료 시 모든 유효 단어 공개

### 6.10 Word Search
- 15×15 격자에 테마별 단어가 8방향으로 숨겨진 퍼즐
- 시작·끝 셀 좌표로 단어 선택
- 힌트 기능: 단어 하나의 위치를 공개 (최대 3회)
- 모든 단어 발견 시 승리

### 6.11 Cryptogram
- 알파벳 치환 암호로 암호화된 명언 해독
- 암호 글자 → 평문 글자 매핑을 하나씩 입력 (예: `"A=T"`)
- 힌트: 글자 하나 공개 (최대 5회) / 체크: 잘못된 매핑 표시
- 전체 해독 성공 시 승리

### 6.12 Letterboxed
- 정사각형 4면에 각 3글자씩, 총 12글자 배치
- 연속으로 같은 면의 글자 사용 불가
- 다음 단어는 이전 단어의 마지막 글자로 시작
- 최소한의 단어로 12글자 모두 사용 시 승리

---

## 7. 프론트엔드 설계

### 7.1 라우팅 (App.tsx)

```typescript
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="baseball"    element={<BaseballPage />} />
      <Route path="wordle"      element={<WordlePage />} />
      <Route path="hangman"     element={<HangmanPage />} />
      <Route path="crossword"   element={<CrosswordPage />} />
      <Route path="spellingbee" element={<SpellingBeePage />} />
      <Route path="wordchain"   element={<WordChainPage />} />
      <Route path="connections" element={<ConnectionsPage />} />
      <Route path="wordladder"  element={<WordLadderPage />} />
      <Route path="boggle"      element={<BogglePage />} />
      <Route path="wordsearch"  element={<WordSearchPage />} />
      <Route path="cryptogram"  element={<CryptogramPage />} />
      <Route path="letterboxed" element={<LetterboxedPage />} />
      <Route path="rankings"    element={<RankingPage />} />
    </Route>
  </Routes>
</BrowserRouter>
```

### 7.2 플레이어 스토어 (Zustand + localStorage)

```typescript
// src/client/features/player/store.ts
// 초기화: Layout mount 시 init() 호출
// localStorage 키: word_game_player_id, word_game_player_name
// LoginModal: playerId 없으면 표시 (ESC로 닫기 불가)
```

### 7.3 공통 컴포넌트

| 컴포넌트 | 역할 |
|---------|------|
| `Layout` | 네비게이션 바, 플레이어 이름, 랭킹 링크, LoginModal 조건 렌더 |
| `GameCard` | 홈 화면 게임 선택 카드 (icon, title, description, badge, variant) |
| `LoginModal` | 최초 접속 이름 입력 (framer-motion, ESC 불가) |
| `SoundToggle` | 사운드 on/off 토글 |

---

## 8. 테스트 전략

### 8.1 단위 테스트 (Vitest)

- **대상**: 게임 서비스 로직 (`createGame`, `submitGuess`, 규칙 검증)
- **주의**: `AppError.code` 검증은 `toThrow()` 불가 → try-catch + `expect((e as AppError).code).toBe(code)`
- **Wordle**: guess 입력에 WORD_LIST에 있는 단어만 사용 (예: CRANE, OCEAN, LIGHT)

### 8.2 통합 테스트 (Vitest + supertest)

- **패턴**: 파일 최상단 `setDbPath(':memory:')` 호출 → 앱 import (lazy init)
- **대상**: API 엔드포인트 전체 흐름 (start → guess → 결과 검증)

### 8.3 E2E 테스트 (Playwright)

- `npx playwright test` (dev 서버 자동 기동, playwright.config.ts에 webServer 설정)
- 게임별 핵심 시나리오 1개 이상

### 8.4 현재 테스트 현황

```
vitest run: 294/294 통과
  단위:   baseball(10) + wordle(8) + hangman(7) + crossword(18)
        + spellingbee(32) + wordchain(14)
        + connections(~8) + wordladder(~8) + boggle(~9) + wordsearch(~8)
        + cryptogram(~8) + letterboxed(~9)
  통합:   baseball(6) + wordle(6) + hangman(6) + crossword(11)
        + spellingbee(11) + wordchain(8)
        + connections(~5) + wordladder(~5) + boggle(~5) + wordsearch(~5)
        + cryptogram(~5) + letterboxed(~5)
tsc --noEmit: 에러 0
vite build: 성공 (533 modules)
```

---

## 9. 구현 이력 (완료)

| Phase | 내용 | 상태 |
|-------|------|------|
| Phase 1 | 프로젝트 초기화 (패키지, tsconfig, vite, shared/) | 완료 |
| Phase 2 | 백엔드 구축 (baseball + wordle + hangman + 공통 인프라) | 완료 |
| Phase 3 | 프론트엔드 구축 (React Router, 3종 게임 UI, framer-motion) | 완료 |
| Phase 4 | 테스트 + 마무리 (단위 25 + 통합 24 + E2E, tsc, vite build) | 완료 |
| Phase 5 | 플레이어 로그인 + 랭킹 (players 테이블, LoginModal, RankingPage) | 완료 |
| Phase 6 | Mini Crossword 추가 (5×5 격자, 힌트/체크 기능) | 완료 |
| Phase 7 | Spelling Bee 추가 (허니콤, 판그램, 9단계 레벨) | 완료 |
| Phase 8 | Word Chain 추가 (끝말잇기, 30초 타이머, 포기 기능) | 완료 |
| Phase 9 | 신규 6종 추가 (Connections, Word Ladder, Boggle, Word Search, Cryptogram, Letterboxed) | 완료 |

---

## 10. 타입 주의사항

- `GameSession.state`는 `unknown` → 서비스에서 `session.state as XxxState` 사용
- `req.params['gameId'] as string` → @types/express v5에서 params가 `string | string[]`
- framer-motion `type: 'spring' as const` → 리터럴 타입 강제 필요
- `AppError.code` 검증: `toThrow()` 불가, try-catch + `(e as AppError).code` 사용

---

## 11. 성공 기준

- [x] 12종 게임 모두 정상 동작
- [x] 플레이어 로그인 + 게임별 랭킹
- [x] 모든 API 엔드포인트 정상 응답
- [x] SQLite 영속 저장 (WAL 모드, 자동 마이그레이션)
- [x] vitest 294/294 통과
- [x] tsc --noEmit 에러 0
- [x] vite build 성공 (533 modules)
- [x] E2E 테스트: 핵심 게임 3종 시나리오
- [x] game_type CHECK 제약 제거 (DB 마이그레이션 불필요, TypeScript가 타입 보장)
