import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, GuessRow } from '../../../shared/types.js';
import type { ConnectionsState } from '../../../shared/types.js';
import { CONNECTIONS } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { PUZZLES } from './puzzles.js';

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export const connectionsService: GameModule = {
  gameType: 'connections',

  createGame(): GameSession {
    const puzzle = PUZZLES[Math.floor(Math.random() * PUZZLES.length)]!;
    const allWords = puzzle.groups.flatMap(g => g.words);
    const shuffledWords = shuffle(allWords);

    const state: ConnectionsState = {
      groups: puzzle.groups.map(g => ({ ...g, solved: false })),
      shuffledWords,
      attemptsLeft: CONNECTIONS.MAX_ATTEMPTS,
      solvedGroups: [],
    };

    return {
      id: randomUUID(),
      gameType: 'connections',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as ConnectionsState;

    if (!session.isActive) {
      throw new AppError('GAME_ALREADY_ENDED', '게임이 이미 끝났습니다', 409);
    }

    const selected = input.split(',').map(w => w.trim().toUpperCase());

    if (selected.length !== CONNECTIONS.WORDS_PER_GROUP) {
      throw new AppError('WRONG_COUNT', `정확히 ${CONNECTIONS.WORDS_PER_GROUP}개를 선택해야 합니다`);
    }

    const alreadySolvedWords = state.groups
      .filter(g => g.solved)
      .flatMap(g => g.words);

    if (selected.some(w => alreadySolvedWords.includes(w))) {
      throw new AppError('ALREADY_SOLVED', '이미 맞힌 그룹의 단어가 포함되어 있습니다');
    }

    const matchedGroup = state.groups.find(
      g =>
        !g.solved &&
        selected.every(w => g.words.includes(w)) &&
        g.words.every(w => selected.includes(w)),
    );

    const oneAway =
      !matchedGroup &&
      state.groups.some(
        g => !g.solved && selected.filter(w => g.words.includes(w)).length === 3,
      );

    if (matchedGroup) {
      matchedGroup.solved = true;
      state.solvedGroups.push(matchedGroup.category);
      session.attempts++;

      const isGameOver = state.solvedGroups.length === CONNECTIONS.GROUP_COUNT;
      if (isGameOver) {
        session.isActive = false;
        session.isWon = true;
      }

      return {
        attempt: session.attempts,
        input,
        result: {
          correct: true,
          category: matchedGroup.category,
          color: matchedGroup.color,
          oneAway: false,
          attemptsLeft: state.attemptsLeft,
          solvedGroups: state.solvedGroups,
        },
        isCorrect: true,
        isGameOver,
      };
    } else {
      state.attemptsLeft--;
      session.attempts++;

      const isGameOver = state.attemptsLeft <= 0;
      if (isGameOver) {
        session.isActive = false;
        session.isWon = false;
      }

      return {
        attempt: session.attempts,
        input,
        result: {
          correct: false,
          oneAway,
          attemptsLeft: state.attemptsLeft,
          solvedGroups: state.solvedGroups,
        },
        isCorrect: false,
        isGameOver,
      };
    }
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as ConnectionsState;

    const solvedGroupDetails = state.groups
      .filter(g => g.solved)
      .map(g => ({
        category: g.category,
        words: g.words,
        color: g.color,
      }));

    return {
      id: session.id,
      gameType: 'connections',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      shuffledWords: state.shuffledWords,
      attemptsLeft: state.attemptsLeft,
      solvedGroups: state.solvedGroups,
      solvedGroupDetails,
      allGroups: !session.isActive
        ? state.groups.map(g => ({ category: g.category, words: g.words, color: g.color }))
        : undefined,
    };
  },
};
