import { randomUUID } from 'crypto';
import type {
  GameModule,
  GameSession,
  GuessResult,
  GuessRow,
  WordleState,
  WordleTile,
  WordleTileStatus,
} from '../../../shared/types.js';
import { WORDLE } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { WORD_LIST, WORD_SET } from './words.js';

function randomAnswer(): string {
  return WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
}

function scoreGuess(answer: string, guess: string): WordleTile[] {
  const tiles: WordleTile[] = Array.from({ length: WORDLE.WORD_LENGTH }, (_, i) => ({
    letter: guess[i],
    status: 'absent' as WordleTileStatus,
  }));

  // 정답에서 아직 매칭되지 않은 글자 수를 추적
  const remaining: Record<string, number> = {};

  // 1차: correct 판정
  for (let i = 0; i < WORDLE.WORD_LENGTH; i++) {
    if (guess[i] === answer[i]) {
      tiles[i].status = 'correct';
    } else {
      remaining[answer[i]] = (remaining[answer[i]] ?? 0) + 1;
    }
  }

  // 2차: present 판정
  for (let i = 0; i < WORDLE.WORD_LENGTH; i++) {
    if (tiles[i].status !== 'correct') {
      const letter = guess[i];
      if ((remaining[letter] ?? 0) > 0) {
        tiles[i].status = 'present';
        remaining[letter]--;
      }
    }
  }

  return tiles;
}

export const wordleService: GameModule = {
  gameType: 'wordle',

  createGame(): GameSession {
    return {
      id: randomUUID(),
      gameType: 'wordle',
      isActive: true,
      isWon: false,
      attempts: 0,
      state: {
        answer: randomAnswer(),
        wordLength: WORDLE.WORD_LENGTH,
        maxAttempts: WORDLE.MAX_ATTEMPTS,
      } as WordleState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as WordleState;
    const guess = (input ?? '').trim().toUpperCase();

    if (guess.length !== WORDLE.WORD_LENGTH || !/^[A-Z]+$/.test(guess)) {
      throw new AppError('INVALID_INPUT', `${WORDLE.WORD_LENGTH}글자 영단어를 입력하세요`);
    }
    if (!WORD_SET.has(guess)) {
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');
    }
    if (session.attempts >= state.maxAttempts) {
      throw new AppError('GAME_ALREADY_ENDED', '최대 시도 횟수를 초과했습니다', 409);
    }

    const tiles = scoreGuess(state.answer, guess);
    session.attempts++;

    const isCorrect = tiles.every(t => t.status === 'correct');
    const isGameOver = isCorrect || session.attempts >= state.maxAttempts;

    if (isGameOver) {
      session.isActive = false;
      session.isWon = isCorrect;
    }

    return {
      attempt: session.attempts,
      input: guess,
      result: { tiles },
      isCorrect,
      isGameOver,
    };
  },

  getPublicView(session: GameSession, guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as WordleState;
    return {
      id: session.id,
      gameType: session.gameType,
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      wordLength: state.wordLength,
      maxAttempts: state.maxAttempts,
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
