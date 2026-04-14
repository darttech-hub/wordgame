import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, ScrambleState, GuessRow } from '../../../shared/types.js';
import { SCRAMBLE } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { SCRAMBLE_WORDS } from './words.js';

// ─── Fisher-Yates 셔플 ────────────────────────────────────────────────────────

export function shuffleWord(word: string): string {
  const letters = word.split('');
  let shuffled: string;
  let attempts = 0;
  do {
    // Fisher-Yates
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j]!, letters[i]!];
    }
    shuffled = letters.join('');
    attempts++;
  } while (shuffled === word && attempts < 100);
  return shuffled;
}

// ─── 점수 계산 ────────────────────────────────────────────────────────────────

export function calculateScore(createdAt: string, hintCount: number): number {
  const elapsed = Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000);
  const score =
    SCRAMBLE.BASE_SCORE -
    elapsed * SCRAMBLE.TIME_PENALTY -
    hintCount * SCRAMBLE.HINT_PENALTY;
  return Math.max(0, score);
}

// ─── 단어 선택 ────────────────────────────────────────────────────────────────

function pickRandomWord(): string {
  // 4~8글자 단어만 (SCRAMBLE_WORDS가 이미 해당 범위)
  const eligible = SCRAMBLE_WORDS.filter(
    w => w.length >= SCRAMBLE.MIN_WORD_LENGTH && w.length <= SCRAMBLE.MAX_WORD_LENGTH,
  );
  return eligible[Math.floor(Math.random() * eligible.length)]!;
}

// ─── GameModule 구현 ──────────────────────────────────────────────────────────

export const scrambleService: GameModule = {
  gameType: 'scramble',

  createGame(): GameSession {
    const word = pickRandomWord();
    const state: ScrambleState = {
      answer: word,
      scrambled: shuffleWord(word),
      hints: [],
      hintCount: 0,
      maxHints: SCRAMBLE.MAX_HINTS,
      timeLimit: SCRAMBLE.TIME_LIMIT,
    };

    return {
      id: randomUUID(),
      gameType: 'scramble',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as ScrambleState;

    // 시간 초과 검증
    const elapsed = (Date.now() - new Date(session.createdAt).getTime()) / 1000;
    if (elapsed > state.timeLimit) {
      session.isActive = false;
      session.isWon = false;
      throw new AppError('TIME_OVER', '시간이 초과되었습니다', 409);
    }

    const guess = input.trim().toUpperCase();
    const isCorrect = guess === state.answer;
    session.attempts++;

    if (isCorrect) {
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input: guess,
      result: {
        isCorrect,
        hints: state.hints,
      },
      isCorrect,
      isGameOver: isCorrect,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as ScrambleState;
    const score = session.isWon ? calculateScore(session.createdAt, state.hintCount) : 0;

    return {
      id: session.id,
      gameType: 'scramble',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      scrambled: state.scrambled,
      wordLength: state.answer.length,
      hints: state.hints,
      hintCount: state.hintCount,
      maxHints: state.maxHints,
      timeLimit: state.timeLimit,
      createdAt: session.createdAt,
      ...(session.isActive ? {} : { answer: state.answer }),
      ...(session.isWon ? { score } : {}),
    };
  },
};
