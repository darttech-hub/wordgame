// ─── 공통 API 응답 ───────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  timestamp: string;
}

// ─── 게임 세션 ────────────────────────────────────────────────────────────────

export type GameType =
  | 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'scramble'
  | 'connections' | 'wordladder' | 'boggle' | 'wordsearch' | 'cryptogram' | 'letterboxed';

export interface GameSession {
  id: string;
  gameType: GameType;
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  state: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface GuessResult {
  attempt: number;
  input: string;
  result: Record<string, unknown>;
  isCorrect: boolean;
  isGameOver: boolean;
}

// ─── 게임 모듈 인터페이스 (플러그인 패턴) ────────────────────────────────────

export interface GameModule {
  readonly gameType: GameType;
  createGame(options?: Record<string, unknown>): GameSession;
  submitGuess(session: GameSession, input: string): GuessResult;
  getPublicView(session: GameSession, guesses: GuessRow[]): Record<string, unknown>;
}

// ─── 숫자야구 ─────────────────────────────────────────────────────────────────

export interface BaseballState {
  answer: number[];
}

export interface BaseballGuessResult {
  strikes: number;
  balls: number;
  input: string;
}

// ─── Wordle ───────────────────────────────────────────────────────────────────

export type WordleTileStatus = 'correct' | 'present' | 'absent';

export interface WordleState {
  answer: string;
  wordLength: number;
  maxAttempts: number;
}

export interface WordleTile {
  letter: string;
  status: WordleTileStatus;
}

export interface WordleGuessResult {
  tiles: WordleTile[];
}

// ─── Hangman ──────────────────────────────────────────────────────────────────

export interface HangmanState {
  word: string;
  displayWord: string[];
  category: string;
  maxWrong: number;
  wrongGuesses: string[];
  guessedLetters: string[];
}

export interface HangmanGuessResult {
  letter: string;
  isCorrect: boolean;
  displayWord: string[];
  wrongGuesses: string[];
  wrongCount: number;
}

// ─── Mini Crossword ───────────────────────────────────────────────────────────

export interface CrosswordCell {
  row: number;
  col: number;
  answer: string;
  isBlocked: boolean;
  number?: number;
}

export interface CrosswordClue {
  number: number;
  direction: 'across' | 'down';
  clue: string;
  startRow: number;
  startCol: number;
  length: number;
  answer: string;
}

export interface CrosswordState {
  grid: CrosswordCell[][];
  clues: CrosswordClue[];
  filledGrid: (string | null)[][];
  solvedClues: number[];
  checkCount: number;
  hintCount: number;
  maxHints: number;
  puzzleId: string;
  difficulty: string;
}

export interface CrosswordGuessResult {
  row: number;
  col: number;
  letter: string;
  isCorrect: boolean | null;
  solvedClues: number[];
  isComplete: boolean;
}

// ─── Spelling Bee ─────────────────────────────────────────────────────────────

export interface SpellingBeeState {
  centerLetter: string;
  outerLetters: string[];
  allLetters: string[];
  validWords: string[];
  foundWords: string[];
  totalScore: number;
  maxScore: number;
  pangrams: string[];
}

export interface SpellingBeeGuessResult {
  word: string;
  score: number;
  isPangram: boolean;
  totalScore: number;
  level: string;
}

// ─── Word Chain ───────────────────────────────────────────────────────────────

export interface WordChainState {
  currentWord: string;
  lastWord: string;
  usedWords: string[];
  chainLength: number;
  timeLimit: number;
  lastGuessAt: string;
  startWord: string;
}

export interface WordChainGuessResult {
  word: string;
  nextStartLetter: string;
  chainLength: number;
  usedWords: string[];
}

// ─── Word Scramble ────────────────────────────────────────────────────────────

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

// ─── Connections ─────────────────────────────────────────────────────────────

export interface ConnectionsGroup {
  category: string;
  words: string[];
  color: 'yellow' | 'green' | 'blue' | 'purple';
  solved: boolean;
}

export interface ConnectionsState {
  groups: ConnectionsGroup[];
  shuffledWords: string[];
  attemptsLeft: number;
  solvedGroups: string[];
}

export interface ConnectionsGuessResult {
  correct: boolean;
  category?: string;
  color?: 'yellow' | 'green' | 'blue' | 'purple';
  oneAway: boolean;
  attemptsLeft: number;
  solvedGroups: string[];
}

// ─── Word Ladder ──────────────────────────────────────────────────────────────

export interface WordLadderState {
  startWord: string;
  targetWord: string;
  currentWord: string;
  steps: string[];
  optimalSteps: number;
}

export interface WordLadderGuessResult {
  word: string;
  stepsCount: number;
  isOptimal: boolean;
  distanceToTarget: number;
  isSolved: boolean;
}

// ─── Boggle ───────────────────────────────────────────────────────────────────

export interface BoggleCell {
  row: number;
  col: number;
}

export interface BoggleState {
  grid: string[][];
  foundWords: string[];
  totalScore: number;
  timeLimit: number;
  startedAt: string;
  validWords: string[];
}

export interface BoggleGuessResult {
  word: string;
  score: number;
  path: BoggleCell[];
  totalScore: number;
  foundCount: number;
}

// ─── Word Search ──────────────────────────────────────────────────────────────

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
  grid: string[][];
  hiddenWords: string[];
  foundWords: string[];
  placements: WordPlacement[];
  hintCount: number;
  theme: string;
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

// ─── Cryptogram ───────────────────────────────────────────────────────────────

export interface CryptogramState {
  cipherText: string;
  plainText: string;
  cipherToPlain: Record<string, string>;
  playerMapping: Record<string, string>;
  revealedLetters: string[];
  hintCount: number;
  maxHints: number;
  uniqueCipherLetters: string[];
}

export interface CryptogramGuessResult {
  cipherLetter: string;
  plainLetter: string;
  isCorrect: boolean;
  filledCount: number;
  totalCount: number;
  isSolved: boolean;
}

// ─── Letterboxed ─────────────────────────────────────────────────────────────

export type LetterboxedSide = 'top' | 'bottom' | 'left' | 'right';

export interface LetterboxedState {
  sides: Record<LetterboxedSide, string[]>;
  allLetters: string[];
  usedLetters: string[];
  wordChain: string[];
  remainingLetters: string[];
  solved: boolean;
  letterSideMap: Record<string, LetterboxedSide>;
}

export interface LetterboxedGuessResult {
  word: string;
  newLettersUsed: string[];
  remainingCount: number;
  wordCount: number;
  isSolved: boolean;
}

// ─── 플레이어 ─────────────────────────────────────────────────────────────────

export interface Player {
  id: string;
  name: string;
  createdAt: string;
}

export interface PlayerRankingEntry {
  rank: number;
  playerId: string;
  playerName: string;
  totalGames: number;
  wonGames: number;
  winRate: number;
  avgAttempts: number | null;
  bestAttempts: number | null;
}

// ─── 통계 ─────────────────────────────────────────────────────────────────────

export interface GameStats {
  gameType: GameType;
  totalGames: number;
  wonGames: number;
  avgAttempts: number | null;
  bestAttempts: number | null;
  winRate: number;
}

// ─── 데이터베이스 행 타입 ─────────────────────────────────────────────────────

export interface GameRow {
  id: string;
  game_type: GameType;
  state: string;
  is_active: number;
  is_won: number;
  attempts: number;
  player_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface GuessRow {
  id: number;
  game_id: string;
  attempt: number;
  input: string;
  result: string;
  created_at: string;
}
