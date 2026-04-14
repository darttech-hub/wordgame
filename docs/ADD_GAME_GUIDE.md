# 새 게임 추가 가이드

이 문서는 Word Games 플랫폼에 새 게임을 추가할 때 수정해야 할 파일과 순서를 정리한 체크리스트입니다.

> **게임 이름 규칙**: 이 문서에서 `{game}`은 소문자 게임 식별자(예: `trivia`, `anagram`), `{Game}`은 PascalCase(예: `Trivia`, `Anagram`)를 의미합니다.

---

## 전체 체크리스트

### Phase 1 — 공유 타입/상수/에러

- [ ] **`src/shared/types.ts`**
  - `GameType` 유니온에 `'{game}'` 추가
  - `{Game}State` 인터페이스 추가 (게임 상태)
  - `{Game}GuessResult` 인터페이스 추가 (추측 결과)

- [ ] **`src/shared/constants.ts`**
  - `{GAME}` 상수 객체 추가

- [ ] **`src/shared/errors.ts`** (필요한 경우만)
  - 새 `ErrorCode` 리터럴 추가
  - `ERROR_STATUS` 맵에 HTTP 상태 코드 추가

> ✅ **`src/server/db.ts`는 더 이상 수정하지 않아도 됩니다.**
> `game_type` CHECK 제약이 제거되었으므로 새 게임 추가 시 DB 마이그레이션이 필요 없습니다.

---

### Phase 2 — 백엔드

- [ ] **`src/server/games/{game}/words.ts`** (단어 목록이 필요한 게임)
  - 단어 배열 + Set 내보내기

- [ ] **`src/server/games/{game}/{game}.service.ts`**
  ```typescript
  export const {game}Service: GameModule = {
    gameType: '{game}',
    createGame(): GameSession { ... },
    submitGuess(session, input): GuessResult { ... },
    getPublicView(session, guesses): Record<string, unknown> { ... },
  };
  ```

- [ ] **`src/server/games/{game}/{game}.repository.ts`**
  ```typescript
  import { GameRepository } from '../GameRepository.js';
  export const {game}Repository = new GameRepository();
  ```

- [ ] **`src/server/games/{game}/{game}.router.ts`**
  - 기본 라우트: `createGameRouter({game}Service, {game}Repository)`
  - 추가 엔드포인트 필요 시 `ext` 라우터 패턴 사용 (spellingbee/wordchain 참고)

- [ ] **`src/server/routes.ts`**
  ```typescript
  import { {game}Router } from './games/{game}/{game}.router.js';
  // setupRoutes 내부:
  app.use('/api/{game}', {game}Router);
  ```

- [ ] **`src/server/players/player.router.ts`** ⚠️ 랭킹 누락 방지
  ```typescript
  // VALID_GAME_TYPES 배열에 '{game}' 추가
  const VALID_GAME_TYPES: GameType[] = ['baseball', 'wordle', 'hangman', ..., '{game}'];
  ```

---

### Phase 3 — 프론트엔드

- [ ] **`src/client/lib/api.ts`**
  - `{Game}Game` 인터페이스 추가
  - `{Game}GuessResult` 인터페이스 추가 (필요 시)
  - `api.{game}` 객체 추가 (`start`, `guess`, `get` + 커스텀 메서드)

- [ ] **`src/client/features/{game}/store.ts`**
  ```typescript
  export const use{Game}Store = create<{Game}Store>((set, get) => ({ ... }));
  ```

- [ ] **`src/client/features/{game}/components/{Game}Game.tsx`** (및 서브 컴포넌트)
  - 시작 화면 / 진행 화면 / 결과 화면 구현
  - `{Game}Game.module.css` 함께 작성

- [ ] **`src/client/pages/{Game}Page.tsx`**
  ```typescript
  export function {Game}Page() {
    return <div className={styles.page}><{Game}Game /></div>;
  }
  ```

- [ ] **`src/client/pages/{Game}Page.module.css`**
  ```css
  .page { max-width: 600px; margin: 0 auto; padding: 24px 16px; }
  ```

- [ ] **`src/client/App.tsx`**
  ```typescript
  import { {Game}Page } from './pages/{Game}Page.js';
  // Routes 내부:
  <Route path="{game}" element={<{Game}Page />} />
  ```

- [ ] **`src/client/pages/HomePage.tsx`**
  ```tsx
  <GameCard to="/{game}" icon="🎮" title="..." description="..." badge="..." variant="..." />
  ```

- [ ] **`src/client/pages/RankingPage.tsx`** ⚠️ 랭킹 누락 방지
  ```typescript
  // GameTab 유니온에 추가
  type GameTab = 'baseball' | 'wordle' | ... | '{game}';

  // TABS 배열에 추가
  const TABS: { key: GameTab; label: string }[] = [
    ...
    { key: '{game}', label: '🎮 {게임 한글명}' },
  ];
  ```

---

### Phase 4 — 테스트

- [ ] **`tests/unit/{game}.service.test.ts`**
  - `createGame()` 검증
  - `submitGuess()` 정상/오류 케이스
  - `getPublicView()` 검증
  - `AppError` 코드 검증 패턴:
    ```typescript
    function expectCode(fn: () => unknown, code: string) {
      let thrown: unknown;
      try { fn(); } catch (e) { thrown = e; }
      expect(thrown).toBeInstanceOf(AppError);
      expect((thrown as AppError).code).toBe(code);
    }
    ```

- [ ] **`tests/integration/{game}.test.ts`**
  - 파일 상단에 반드시 `setDbPath(':memory:')` 먼저 호출 후 앱 import
  - `POST /start`, `POST /:id/guess`, `GET /:id`, 오류 케이스, 커스텀 엔드포인트

---

## 파일 생성 요약 (신규 파일)

```
src/server/games/{game}/
  ├── words.ts              (단어 목록, 선택)
  ├── {game}.service.ts     (GameModule 구현)
  ├── {game}.repository.ts  (GameRepository 인스턴스)
  └── {game}.router.ts      (Express 라우터)

src/client/features/{game}/
  ├── store.ts
  └── components/
      ├── {Game}Game.tsx
      └── {Game}Game.module.css

src/client/pages/
  ├── {Game}Page.tsx
  └── {Game}Page.module.css

tests/unit/{game}.service.test.ts
tests/integration/{game}.test.ts
```

## 수정 파일 요약 (기존 파일)

```
src/shared/types.ts                    GameType 유니온, State/GuessResult 인터페이스
src/shared/constants.ts                {GAME} 상수
src/shared/errors.ts                   ErrorCode (필요 시)
src/server/routes.ts                   라우터 import + 등록
src/server/players/player.router.ts    VALID_GAME_TYPES에 '{game}' 추가  ⚠️ 랭킹
src/client/lib/api.ts                  Game 타입 + api.{game} 함수
src/client/App.tsx                     Route 추가
src/client/pages/HomePage.tsx          GameCard 추가
src/client/pages/RankingPage.tsx       GameTab 유니온 + TABS 배열에 추가  ⚠️ 랭킹
```

---

## 핵심 패턴 레퍼런스

| 패턴 | 참고 파일 |
|------|-----------|
| 기본 게임 (단순 guess) | `src/server/games/wordle/` |
| 커스텀 엔드포인트 추가 | `src/server/games/spellingbee/spellingbee.router.ts` |
| 클라이언트 타이머 | `src/client/features/wordchain/store.ts` |
| framer-motion 애니메이션 | `src/client/features/baseball/BaseballGame.tsx` |
| SVG 컴포넌트 | `src/client/features/hangman/components/HangmanFigure.tsx` |
| 그리드 UI | `src/client/features/crossword/components/CrosswordGrid.tsx` |

---

## 타입 주의사항

- `GameSession.state`는 `unknown` → 서비스에서 `session.state as {Game}State` 사용
- `req.params['gameId'] as string` → @types/express v5에서 params가 `string | string[]`
- framer-motion `type: 'spring' as const` → 리터럴 타입 강제 필요
- `AppError.code` 검증: `toThrow()` 불가, try-catch + `(e as AppError).code` 사용
