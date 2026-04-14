import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, GuessRow, WordSearchState } from '../../../shared/types.js';
import { WORDSEARCH } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { THEMES, randomTheme } from './themes.js';
import { generateGrid, DIRECTION_DELTAS } from './grid.js';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export const wordSearchService: GameModule = {
  gameType: 'wordsearch',

  createGame(options?: Record<string, unknown>): GameSession {
    const theme = (typeof options?.['theme'] === 'string' ? options['theme'] : null) ?? randomTheme();
    const themeData = THEMES[theme] ?? THEMES[randomTheme()]!;
    const words = shuffle([...themeData.words]).slice(0, 12);
    const { grid, placements } = generateGrid(words);

    const state: WordSearchState = {
      grid,
      hiddenWords: words,
      foundWords: [],
      placements,
      hintCount: WORDSEARCH.MAX_HINTS,
      theme,
    };

    return {
      id: randomUUID(),
      gameType: 'wordsearch',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as WordSearchState;
    const parts = input.split(',').map(Number);
    if (parts.length !== 4 || parts.some(n => isNaN(n))) {
      throw new AppError('INVALID_SELECTION', '형식: r1,c1,r2,c2');
    }
    const [r1, c1, r2, c2] = parts as [number, number, number, number];
    const N = WORDSEARCH.GRID_SIZE;
    if ([r1, c1, r2, c2].some(n => n < 0 || n >= N)) {
      throw new AppError('INVALID_SELECTION', '범위 초과');
    }

    const matched = state.placements.find(p => {
      const [dr, dc] = DIRECTION_DELTAS[p.direction]!;
      const endR = p.startRow + dr * (p.word.length - 1);
      const endC = p.startCol + dc * (p.word.length - 1);
      return (
        (p.startRow === r1 && p.startCol === c1 && endR === r2 && endC === c2) ||
        (p.startRow === r2 && p.startCol === c2 && endR === r1 && endC === c1)
      );
    });

    if (!matched) {
      throw new AppError('INVALID_SELECTION', '해당 범위에 단어가 없습니다');
    }
    if (state.foundWords.includes(matched.word)) {
      throw new AppError('ALREADY_FOUND', '이미 찾은 단어입니다');
    }

    state.foundWords.push(matched.word);
    session.attempts++;
    const isSolved = state.foundWords.length === state.hiddenWords.length;
    if (isSolved) {
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input,
      result: {
        word: matched.word,
        placement: matched,
        foundCount: state.foundWords.length,
        totalCount: state.hiddenWords.length,
        isSolved,
      },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as WordSearchState;
    return {
      id: session.id,
      gameType: 'wordsearch',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      grid: state.grid,
      hiddenWords: state.hiddenWords,
      foundWords: state.foundWords,
      hintCount: state.hintCount,
      theme: state.theme,
      placements: !session.isActive ? state.placements : undefined,
    };
  },
};
