import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, GuessRow, LetterboxedSide } from '../../../shared/types.js';
import type { LetterboxedState } from '../../../shared/types.js';
import { AppError } from '../../../shared/errors.js';
import { LETTERBOXED_WORD_SET } from './words.js';
import { PUZZLES } from './puzzles.js';
import { validateWord } from './validator.js';

export const letterboxedService: GameModule = {
  gameType: 'letterboxed',

  createGame(): GameSession {
    const puzzle = PUZZLES[Math.floor(Math.random() * PUZZLES.length)]!;
    const sides = puzzle.sides;
    const allLetters = (Object.values(sides) as string[][]).flat();
    const letterSideMap: Record<string, LetterboxedSide> = {};
    for (const [side, letters] of Object.entries(sides) as [LetterboxedSide, string[]][]) {
      letters.forEach(l => { letterSideMap[l] = side; });
    }

    return {
      id: randomUUID(),
      gameType: 'letterboxed',
      isActive: true,
      isWon: false,
      attempts: 0,
      state: {
        sides,
        allLetters,
        usedLetters: [],
        wordChain: [],
        remainingLetters: [...allLetters],
        solved: false,
        letterSideMap,
      } as LetterboxedState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as LetterboxedState;
    const word = input.trim().toUpperCase();

    validateWord(word, state.letterSideMap, state.allLetters, state.wordChain);

    if (!LETTERBOXED_WORD_SET.has(word)) {
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');
    }

    const newLetters = [...word].filter(c => !state.usedLetters.includes(c));
    newLetters.forEach(c => state.usedLetters.push(c));
    state.wordChain.push(word);
    state.remainingLetters = state.allLetters.filter(l => !state.usedLetters.includes(l));
    session.attempts++;
    session.updatedAt = new Date().toISOString();

    const isSolved = state.remainingLetters.length === 0;
    if (isSolved) {
      state.solved = true;
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input: word,
      result: {
        word,
        newLettersUsed: newLetters,
        remainingCount: state.remainingLetters.length,
        wordCount: state.wordChain.length,
        isSolved,
      },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as LetterboxedState;
    return {
      id: session.id,
      gameType: 'letterboxed',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      sides: state.sides,
      allLetters: state.allLetters,
      usedLetters: state.usedLetters,
      wordChain: state.wordChain,
      remainingLetters: state.remainingLetters,
      wordCount: state.wordChain.length,
      nextStartLetter: state.wordChain.length > 0
        ? state.wordChain[state.wordChain.length - 1]!.slice(-1)
        : null,
    };
  },
};
