// ─── 플레이어 타입 ────────────────────────────────────────────────────────────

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

// ─── 타입 정의 ────────────────────────────────────────────────────────────────

export type TileStatus = 'correct' | 'present' | 'absent';

export interface Tile {
  letter: string;
  status: TileStatus;
}

export interface BaseballGuess {
  attempt: number;
  input: string;
  result: { strikes: number; balls: number };
}

export interface WordleGuess {
  attempt: number;
  input: string;
  result: { tiles: Tile[] };
}

export interface HangmanGuess {
  attempt: number;
  input: string;
  result: {
    letter: string;
    isCorrect: boolean;
    displayWord: string[];
    wrongGuesses: string[];
    wrongCount: number;
  };
}

export interface BaseballGame {
  id: string;
  gameType: 'baseball';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  answer?: number[];
  guesses: BaseballGuess[];
}

export interface WordleGame {
  id: string;
  gameType: 'wordle';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  wordLength: number;
  maxAttempts: number;
  answer?: string;
  guesses: WordleGuess[];
}

export interface CrosswordClueMeta {
  number: number;
  direction: 'across' | 'down';
  clue: string;
  length: number;
  startRow: number;
  startCol: number;
}

export interface CrosswordGame {
  id: string;
  gameType: 'crossword';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  gridSize: number;
  puzzleId: string;
  difficulty: string;
  gridMeta: Array<Array<{ isBlocked: boolean; number: number | null }>>;
  filledGrid: (string | null)[][];
  clues: CrosswordClueMeta[];
  solvedClues: number[];
  hintCount: number;
  maxHints: number;
  checkCount: number;
  createdAt: string;
}

export interface CrosswordGuessResult {
  attempt: number;
  input: string;
  result: {
    row: number;
    col: number;
    letter: string;
    isCorrect: boolean | null;
    solvedClues: number[];
    isComplete: boolean;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface HangmanGame {
  id: string;
  gameType: 'hangman';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  category: string;
  maxWrong: number;
  displayWord: string[];
  wrongGuesses: string[];
  wrongCount: number;
  guessedLetters: string[];
  word?: string;
}

export interface SpellingBeeGame {
  id: string;
  gameType: 'spellingbee';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  centerLetter: string;
  outerLetters: string[];
  foundWords: string[];
  totalScore: number;
  maxScore: number;
  level: string;
  validWordCount: number;
  createdAt: string;
}

export interface SpellingBeeGuessResult {
  attempt: number;
  input: string;
  result: {
    word: string;
    score: number;
    isPangram: boolean;
    totalScore: number;
    level: string;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface WordChainGame {
  id: string;
  gameType: 'wordchain';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  startWord: string;
  lastWord: string;
  nextStartLetter: string;
  chainLength: number;
  usedWords: string[];
  timeLeft: number;
  timeLimit: number;
  createdAt: string;
}

export interface WordChainGuessResult {
  attempt: number;
  input: string;
  result: {
    word: string;
    nextStartLetter: string;
    chainLength: number;
    usedWords: string[];
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface WordChainGiveUpResult {
  chainLength: number;
  usedWords: string[];
}

export interface ScrambleGame {
  id: string;
  gameType: 'scramble';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  scrambled: string;
  wordLength: number;
  hints: string[];
  hintCount: number;
  maxHints: number;
  timeLimit: number;
  createdAt: string;
  answer?: string;
  score?: number;
}

export interface ScrambleGuessResult {
  attempt: number;
  input: string;
  result: {
    isCorrect: boolean;
    hints: string[];
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface ScrambleHintResult {
  hints: string[];
  hintCount: number;
}

export interface SpellingBeeFinishResult {
  foundWords: string[];
  totalScore: number;
  maxScore: number;
  pangrams: string[];
  validWordCount: number;
}

// ─── Connections ─────────────────────────────────────────────────────────────

export interface ConnectionsGroupPublic {
  category: string;
  words: string[];
  color: 'yellow' | 'green' | 'blue' | 'purple';
}

export interface ConnectionsGame {
  id: string;
  gameType: 'connections';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  shuffledWords: string[];
  attemptsLeft: number;
  solvedGroups: string[];
  solvedGroupDetails: ConnectionsGroupPublic[];
  allGroups?: ConnectionsGroupPublic[];
}

export interface ConnectionsGuessResult {
  attempt: number;
  input: string;
  result: {
    correct: boolean;
    category?: string;
    color?: 'yellow' | 'green' | 'blue' | 'purple';
    oneAway: boolean;
    attemptsLeft: number;
    solvedGroups: string[];
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

// ─── Word Ladder ──────────────────────────────────────────────────────────────

export interface WordLadderGame {
  id: string;
  gameType: 'wordladder';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  startWord: string;
  targetWord: string;
  currentWord: string;
  steps: string[];
  stepsCount: number;
  optimalSteps: number;
  distanceToTarget: number;
}

export interface WordLadderGuessResult {
  attempt: number;
  input: string;
  result: {
    word: string;
    stepsCount: number;
    isOptimal: boolean;
    distanceToTarget: number;
    isSolved: boolean;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

// ─── Boggle ───────────────────────────────────────────────────────────────────

export interface BoggleCellPos {
  row: number;
  col: number;
}

export interface BoggleGame {
  id: string;
  gameType: 'boggle';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  grid: string[][];
  foundWords: string[];
  totalScore: number;
  timeLeft: number;
  timeLimit: number;
  totalValidWords: number;
}

export interface BoggleGuessResult {
  attempt: number;
  input: string;
  result: {
    word: string;
    score: number;
    path: BoggleCellPos[];
    totalScore: number;
    foundCount: number;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface BoggleFinishResult {
  foundWords: string[];
  totalScore: number;
  totalValidWords: number;
  allValidWords: string[];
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

export interface WordSearchGame {
  id: string;
  gameType: 'wordsearch';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  grid: string[][];
  hiddenWords: string[];
  foundWords: string[];
  hintCount: number;
  theme: string;
  placements?: WordPlacement[];
}

export interface WordSearchGuessResult {
  attempt: number;
  input: string;
  result: {
    word: string;
    placement: WordPlacement;
    foundCount: number;
    totalCount: number;
    isSolved: boolean;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface WordSearchHintResult {
  word: string;
  placement: WordPlacement;
  hintCount: number;
}

// ─── Cryptogram ───────────────────────────────────────────────────────────────

export interface CryptogramGame {
  id: string;
  gameType: 'cryptogram';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  cipherText: string;
  playerMapping: Record<string, string>;
  revealedLetters: string[];
  hintCount: number;
  uniqueCipherLetters: string[];
  filledCount: number;
  totalCount: number;
  solution?: string;
}

export interface CryptogramGuessResult {
  attempt: number;
  input: string;
  result: {
    cipherLetter: string;
    plainLetter: string;
    isCorrect: boolean;
    filledCount: number;
    totalCount: number;
    isSolved: boolean;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

export interface CryptogramHintResult {
  cipherLetter: string;
  plainLetter: string;
  hintCount: number;
}

export interface CryptogramCheckResult {
  errorLetters: string[];
}

// ─── Letterboxed ─────────────────────────────────────────────────────────────

export interface LetterboxedGame {
  id: string;
  gameType: 'letterboxed';
  isActive: boolean;
  isWon: boolean;
  attempts: number;
  sides: Record<'top' | 'bottom' | 'left' | 'right', string[]>;
  allLetters: string[];
  usedLetters: string[];
  wordChain: string[];
  remainingLetters: string[];
  wordCount: number;
  nextStartLetter: string | null;
}

export interface LetterboxedGuessResult {
  attempt: number;
  input: string;
  result: {
    word: string;
    newLettersUsed: string[];
    remainingCount: number;
    wordCount: number;
    isSolved: boolean;
  };
  isCorrect: boolean;
  isGameOver: boolean;
}

// ─── HTTP 클라이언트 ───────────────────────────────────────────────────────────

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  timestamp: string;
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success || json.data === undefined) {
    throw new ApiError(json.error?.code ?? 'UNKNOWN', json.error?.message ?? '요청 실패');
  }
  return json.data;
}

// ─── API 함수 ─────────────────────────────────────────────────────────────────

export const api = {
  players: {
    login: (name: string) =>
      request<Player>('/api/players', { method: 'POST', body: JSON.stringify({ name }) }),
    get: (id: string) =>
      request<Player>(`/api/players/${id}`),
  },

  rankings: {
    get: (gameType: string) =>
      request<PlayerRankingEntry[]>(`/api/rankings/${gameType}`),
  },

  baseball: {
    start: (playerId?: string | null) =>
      request<BaseballGame>('/api/games/start', { method: 'POST', body: JSON.stringify(playerId ? { playerId } : {}) }),

    guess: (gameId: string, input: string) =>
      request<unknown>(`/api/games/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),

    get: (gameId: string) =>
      request<BaseballGame>(`/api/games/${gameId}`),

    end: (gameId: string) =>
      request<{ message: string; answer: number[] }>(`/api/games/${gameId}/end`, {
        method: 'POST',
        body: '{}',
      }),
  },

  wordle: {
    start: (playerId?: string | null) =>
      request<WordleGame>('/api/wordle/start', { method: 'POST', body: JSON.stringify(playerId ? { playerId } : {}) }),

    guess: (gameId: string, input: string) =>
      request<unknown>(`/api/wordle/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),

    get: (gameId: string) =>
      request<WordleGame>(`/api/wordle/${gameId}`),
  },

  hangman: {
    start: (category?: string, playerId?: string | null) =>
      request<HangmanGame>('/api/hangman/start', {
        method: 'POST',
        body: JSON.stringify({ ...(category ? { category } : {}), ...(playerId ? { playerId } : {}) }),
      }),

    guess: (gameId: string, input: string) =>
      request<unknown>(`/api/hangman/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),

    get: (gameId: string) =>
      request<HangmanGame>(`/api/hangman/${gameId}`),
  },

  crossword: {
    start: (difficulty?: string, playerId?: string | null) =>
      request<CrosswordGame>('/api/crossword/start', {
        method: 'POST',
        body: JSON.stringify({
          ...(difficulty ? { difficulty } : {}),
          ...(playerId ? { playerId } : {}),
        }),
      }),

    guess: (gameId: string, row: number, col: number, letter: string) =>
      request<CrosswordGuessResult>(`/api/crossword/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input: `${row},${col},${letter}` }),
      }),

    get: (gameId: string) =>
      request<CrosswordGame>(`/api/crossword/${gameId}`),

    check: (gameId: string) =>
      request<{ errors: Array<{ row: number; col: number }>; checkCount: number }>(
        `/api/crossword/${gameId}/check`,
        { method: 'POST', body: '{}' },
      ),

    hint: (gameId: string, clueNumber: number, direction: 'across' | 'down') =>
      request<{ revealed: { row: number; col: number; letter: string } | null; hintCount: number; solvedClues: number[] }>(
        `/api/crossword/${gameId}/hint`,
        { method: 'POST', body: JSON.stringify({ clueNumber, direction }) },
      ),
  },

  spellingbee: {
    start: (playerId?: string | null) =>
      request<SpellingBeeGame>('/api/spellingbee/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),

    guess: (gameId: string, input: string) =>
      request<SpellingBeeGuessResult>(`/api/spellingbee/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),

    get: (gameId: string) =>
      request<SpellingBeeGame>(`/api/spellingbee/${gameId}`),

    finish: (gameId: string) =>
      request<SpellingBeeFinishResult>(`/api/spellingbee/${gameId}/finish`, {
        method: 'POST',
        body: '{}',
      }),
  },

  wordchain: {
    start: (playerId?: string | null) =>
      request<WordChainGame>('/api/wordchain/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),

    guess: (gameId: string, input: string) =>
      request<WordChainGuessResult>(`/api/wordchain/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),

    get: (gameId: string) =>
      request<WordChainGame>(`/api/wordchain/${gameId}`),

    giveUp: (gameId: string) =>
      request<WordChainGiveUpResult>(`/api/wordchain/${gameId}/giveup`, {
        method: 'POST',
        body: '{}',
      }),
  },

  scramble: {
    start: (playerId?: string | null) =>
      request<ScrambleGame>('/api/scramble/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),

    guess: (gameId: string, input: string) =>
      request<ScrambleGuessResult>(`/api/scramble/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),

    get: (gameId: string) =>
      request<ScrambleGame>(`/api/scramble/${gameId}`),

    hint: (gameId: string) =>
      request<ScrambleHintResult>(`/api/scramble/${gameId}/hint`, {
        method: 'POST',
        body: '{}',
      }),
  },

  connections: {
    start: (playerId?: string | null) =>
      request<ConnectionsGame>('/api/connections/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),
    guess: (gameId: string, words: string[]) =>
      request<ConnectionsGuessResult>(`/api/connections/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input: words.join(',') }),
      }),
    get: (gameId: string) =>
      request<ConnectionsGame>(`/api/connections/${gameId}`),
  },

  wordladder: {
    start: (playerId?: string | null) =>
      request<WordLadderGame>('/api/wordladder/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),
    guess: (gameId: string, input: string) =>
      request<WordLadderGuessResult>(`/api/wordladder/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),
    get: (gameId: string) =>
      request<WordLadderGame>(`/api/wordladder/${gameId}`),
  },

  boggle: {
    start: (playerId?: string | null) =>
      request<BoggleGame>('/api/boggle/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),
    guess: (gameId: string, word: string, path: BoggleCellPos[]) =>
      request<BoggleGuessResult>(`/api/boggle/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input: `${word}:${path.map(p => `${p.row}${p.col}`).join(',')}` }),
      }),
    get: (gameId: string) =>
      request<BoggleGame>(`/api/boggle/${gameId}`),
    finish: (gameId: string) =>
      request<BoggleFinishResult>(`/api/boggle/${gameId}/finish`, {
        method: 'POST',
        body: '{}',
      }),
  },

  wordsearch: {
    start: (theme?: string, playerId?: string | null) =>
      request<WordSearchGame>('/api/wordsearch/start', {
        method: 'POST',
        body: JSON.stringify({ ...(theme ? { theme } : {}), ...(playerId ? { playerId } : {}) }),
      }),
    guess: (gameId: string, r1: number, c1: number, r2: number, c2: number) =>
      request<WordSearchGuessResult>(`/api/wordsearch/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input: `${r1},${c1},${r2},${c2}` }),
      }),
    get: (gameId: string) =>
      request<WordSearchGame>(`/api/wordsearch/${gameId}`),
    hint: (gameId: string) =>
      request<WordSearchHintResult>(`/api/wordsearch/${gameId}/hint`, {
        method: 'POST',
        body: '{}',
      }),
  },

  cryptogram: {
    start: (playerId?: string | null) =>
      request<CryptogramGame>('/api/cryptogram/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),
    guess: (gameId: string, cipherLetter: string, plainLetter: string) =>
      request<CryptogramGuessResult>(`/api/cryptogram/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input: `${cipherLetter}=${plainLetter}` }),
      }),
    get: (gameId: string) =>
      request<CryptogramGame>(`/api/cryptogram/${gameId}`),
    hint: (gameId: string) =>
      request<CryptogramHintResult>(`/api/cryptogram/${gameId}/hint`, {
        method: 'POST',
        body: '{}',
      }),
    check: (gameId: string) =>
      request<CryptogramCheckResult>(`/api/cryptogram/${gameId}/check`, {
        method: 'POST',
        body: '{}',
      }),
  },

  letterboxed: {
    start: (playerId?: string | null) =>
      request<LetterboxedGame>('/api/letterboxed/start', {
        method: 'POST',
        body: JSON.stringify(playerId ? { playerId } : {}),
      }),
    guess: (gameId: string, input: string) =>
      request<LetterboxedGuessResult>(`/api/letterboxed/${gameId}/guess`, {
        method: 'POST',
        body: JSON.stringify({ input }),
      }),
    get: (gameId: string) =>
      request<LetterboxedGame>(`/api/letterboxed/${gameId}`),
    reset: (gameId: string) =>
      request<{ sides: Record<string, string[]>; wordChain: string[]; remainingLetters: string[] }>(
        `/api/letterboxed/${gameId}/reset`,
        { method: 'POST', body: '{}' },
      ),
  },
};
