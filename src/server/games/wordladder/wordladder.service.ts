import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, WordLadderState, GuessRow } from '../../../shared/types.js';
import { AppError } from '../../../shared/errors.js';
import { LADDER_WORD_SET } from './words.js';
import { isOneStep, countDiff } from './bfs.js';
import { PUZZLES } from './puzzles.js';

export const wordLadderService: GameModule = {
  gameType: 'wordladder',

  createGame(): GameSession {
    const puzzle = PUZZLES[Math.floor(Math.random() * PUZZLES.length)]!;
    const state: WordLadderState = {
      startWord: puzzle.start,
      targetWord: puzzle.target,
      currentWord: puzzle.start,
      steps: [puzzle.start],
      optimalSteps: puzzle.optimalSteps,
    };
    return {
      id: randomUUID(),
      gameType: 'wordladder',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as WordLadderState;
    const word = input.trim().toUpperCase();

    if (!LADDER_WORD_SET.has(word)) {
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');
    }

    if (!isOneStep(state.currentWord, word)) {
      throw new AppError('NOT_ONE_STEP', '정확히 1글자만 변경해야 합니다');
    }

    state.steps.push(word);
    state.currentWord = word;
    session.attempts++;
    session.updatedAt = new Date().toISOString();

    const isSolved = word === state.targetWord;
    const distanceToTarget = countDiff(word, state.targetWord);
    const stepsCount = state.steps.length - 1;
    const isOptimal = stepsCount <= state.optimalSteps;

    if (isSolved) {
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input: word,
      result: {
        word,
        stepsCount,
        isOptimal,
        distanceToTarget,
        isSolved,
      },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as WordLadderState;
    return {
      id: session.id,
      gameType: 'wordladder',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      startWord: state.startWord,
      targetWord: state.targetWord,
      currentWord: state.currentWord,
      steps: state.steps,
      stepsCount: state.steps.length - 1,
      optimalSteps: state.optimalSteps,
      distanceToTarget: countDiff(state.currentWord, state.targetWord),
      createdAt: session.createdAt,
    };
  },
};
