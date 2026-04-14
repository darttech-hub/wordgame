// ─── 숫자야구 ─────────────────────────────────────────────────────────────────

export const BASEBALL = {
  DIGIT_COUNT: 3,
  MIN_DIGIT: 0,
  MAX_DIGIT: 9,
} as const;

// ─── Wordle ───────────────────────────────────────────────────────────────────

export const WORDLE = {
  WORD_LENGTH: 5,
  MAX_ATTEMPTS: 6,
} as const;

// ─── Hangman ──────────────────────────────────────────────────────────────────

export const HANGMAN = {
  MAX_WRONG: 6,
  CATEGORIES: ['fruit', 'animal', 'country', 'sport', 'color'] as const,
} as const;

export type HangmanCategory = (typeof HANGMAN.CATEGORIES)[number];

// ─── Mini Crossword ───────────────────────────────────────────────────────────

export const CROSSWORD = {
  GRID_SIZE: 5,
  MAX_HINTS: 3,
} as const;

// ─── Spelling Bee ─────────────────────────────────────────────────────────────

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

// ─── Word Chain ───────────────────────────────────────────────────────────────

export const WORDCHAIN = {
  TIME_LIMIT: 30,
  MIN_WORD_LENGTH: 3,
  DEAD_END_LETTERS: ['Q', 'X'] as const,
} as const;

// ─── Word Scramble ────────────────────────────────────────────────────────────

export const SCRAMBLE = {
  TIME_LIMIT: 60,         // 초
  MAX_HINTS: 3,
  HINT_PENALTY: 10,       // 점수 차감
  TIME_PENALTY: 1,        // 초당 점수 차감
  BASE_SCORE: 100,
  MIN_WORD_LENGTH: 4,
  MAX_WORD_LENGTH: 8,
} as const;

// ─── Connections ──────────────────────────────────────────────────────────────

export const CONNECTIONS = {
  WORDS_PER_GROUP: 4,
  GROUP_COUNT: 4,
  MAX_ATTEMPTS: 4,
  COLORS: ['yellow', 'green', 'blue', 'purple'] as const,
} as const;

// ─── Word Ladder ──────────────────────────────────────────────────────────────

export const WORDLADDER = {
  MIN_WORD_LENGTH: 4,
  MAX_WORD_LENGTH: 5,
} as const;

// ─── Boggle ───────────────────────────────────────────────────────────────────

export const BOGGLE = {
  GRID_SIZE: 4,
  TIME_LIMIT: 180,
  MIN_WORD_LENGTH: 3,
  SCORES: { 3: 1, 4: 1, 5: 2, 6: 3, 7: 5 } as Record<number, number>,
  LONG_WORD_SCORE: 11,
  MIN_VOWELS: 4,
} as const;

// ─── Word Search ──────────────────────────────────────────────────────────────

export const WORDSEARCH = {
  GRID_SIZE: 15,
  MAX_HINTS: 3,
  DIRECTIONS: ['right', 'left', 'down', 'up', 'down-right', 'down-left', 'up-right', 'up-left'] as const,
} as const;

// ─── Cryptogram ───────────────────────────────────────────────────────────────

export const CRYPTOGRAM = {
  MAX_HINTS: 3,
} as const;

// ─── Letterboxed ──────────────────────────────────────────────────────────────

export const LETTERBOXED = {
  LETTERS_PER_SIDE: 3,
  TOTAL_SIDES: 4,
  TOTAL_LETTERS: 12,
  MIN_WORD_LENGTH: 3,
} as const;

// ─── 서버 ─────────────────────────────────────────────────────────────────────

export const SERVER = {
  PORT: Number(process.env['PORT'] || 3000),
  DB_PATH: process.env['DB_PATH'] || './data/games.db',
} as const;
