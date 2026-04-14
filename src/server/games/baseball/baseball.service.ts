import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, GuessRow, BaseballState } from '../../../shared/types.js';
import { BASEBALL } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';

function generateAnswer(): number[] {
  const digits = Array.from({ length: 10 }, (_, i) => i);
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  return digits.slice(0, BASEBALL.DIGIT_COUNT);
}

function parseInput(input: string): number[] {
  const trimmed = (input ?? '').trim();
  if (!/^\d{3}$/.test(trimmed)) {
    throw new AppError('INVALID_INPUT', '3자리 숫자를 입력하세요');
  }
  const digits = trimmed.split('').map(Number);
  if (new Set(digits).size !== BASEBALL.DIGIT_COUNT) {
    throw new AppError('INVALID_INPUT', '중복되지 않는 숫자를 입력하세요');
  }
  return digits;
}

export const baseballService: GameModule = {
  gameType: 'baseball',

  createGame(): GameSession {
    return {
      id: randomUUID(),
      gameType: 'baseball',
      isActive: true,
      isWon: false,
      attempts: 0,
      state: { answer: generateAnswer() } as BaseballState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as BaseballState;
    const guess = parseInput(input);

    let strikes = 0;
    let balls = 0;
    for (let i = 0; i < BASEBALL.DIGIT_COUNT; i++) {
      if (guess[i] === state.answer[i]) {
        strikes++;
      } else if (state.answer.includes(guess[i])) {
        balls++;
      }
    }

    session.attempts++;
    const isCorrect = strikes === BASEBALL.DIGIT_COUNT;
    if (isCorrect) {
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input: guess.join(''),
      result: { strikes, balls },
      isCorrect,
      isGameOver: !session.isActive,
    };
  },

  getPublicView(session: GameSession, guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as BaseballState;
    return {
      id: session.id,
      gameType: session.gameType,
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      createdAt: session.createdAt,
      ...(session.isActive ? {} : { answer: state.answer }),
      guesses: guesses.map(g => ({
        attempt: g.attempt,
        input: g.input,
        result: JSON.parse(g.result) as Record<string, unknown>,
      })),
    };
  },
};
