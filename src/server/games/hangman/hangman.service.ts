import { randomUUID } from 'crypto';
import type {
  GameModule,
  GameSession,
  GuessResult,
  GuessRow,
  HangmanState,
} from '../../../shared/types.js';
import { HANGMAN, type HangmanCategory } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { getRandomWord } from './words.js';

function buildInitialDisplay(word: string): string[] {
  // 첫 글자와 마지막 글자를 공개
  return word.split('').map((ch, i) =>
    i === 0 || i === word.length - 1 ? ch : '_'
  );
}

export const hangmanService: GameModule = {
  gameType: 'hangman',

  createGame(options?: Record<string, unknown>): GameSession {
    const categories = HANGMAN.CATEGORIES;
    const category = (
      typeof options?.category === 'string' && (categories as readonly string[]).includes(options.category)
        ? options.category
        : categories[Math.floor(Math.random() * categories.length)]
    ) as HangmanCategory;

    const word = getRandomWord(category);
    const displayWord = buildInitialDisplay(word);
    // 공개된 글자를 guessedLetters에 포함
    const revealed = new Set(
      displayWord.filter(ch => ch !== '_')
    );

    return {
      id: randomUUID(),
      gameType: 'hangman',
      isActive: true,
      isWon: false,
      attempts: 0,
      state: {
        word,
        displayWord,
        category,
        maxWrong: HANGMAN.MAX_WRONG,
        wrongGuesses: [],
        guessedLetters: [...revealed],
      } as HangmanState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as HangmanState;
    const letter = (input ?? '').trim().toUpperCase();

    if (letter.length !== 1 || !/^[A-Z]$/.test(letter)) {
      throw new AppError('INVALID_INPUT', '알파벳 1글자를 입력하세요');
    }
    if (state.guessedLetters.includes(letter)) {
      throw new AppError('ALREADY_GUESSED', '이미 추측한 글자입니다');
    }

    state.guessedLetters.push(letter);
    const isCorrect = state.word.includes(letter);

    if (isCorrect) {
      for (let i = 0; i < state.word.length; i++) {
        if (state.word[i] === letter) {
          state.displayWord[i] = letter;
        }
      }
    } else {
      state.wrongGuesses.push(letter);
    }

    session.attempts++;
    const allRevealed = state.displayWord.every(ch => ch !== '_');
    const tooManyWrong = state.wrongGuesses.length >= state.maxWrong;
    const isGameOver = allRevealed || tooManyWrong;

    if (isGameOver) {
      session.isActive = false;
      session.isWon = allRevealed;
    }

    const result = {
      letter,
      isCorrect,
      displayWord: [...state.displayWord],
      wrongGuesses: [...state.wrongGuesses],
      wrongCount: state.wrongGuesses.length,
    };

    return {
      attempt: session.attempts,
      input: letter,
      result,
      isCorrect,
      isGameOver,
    };
  },

  getPublicView(session: GameSession, guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as HangmanState;
    return {
      id: session.id,
      gameType: session.gameType,
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      category: state.category,
      maxWrong: state.maxWrong,
      displayWord: state.displayWord,
      wrongGuesses: state.wrongGuesses,
      wrongCount: state.wrongGuesses.length,
      guessedLetters: state.guessedLetters,
      createdAt: session.createdAt,
      ...(session.isActive ? {} : { word: state.word }),
      guesses: guesses.map(g => ({
        attempt: g.attempt,
        input: g.input,
        result: JSON.parse(g.result) as Record<string, unknown>,
      })),
    };
  },
};
