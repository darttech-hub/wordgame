import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, GuessRow } from '../../../shared/types.js';
import type { BoggleState, BoggleCell } from '../../../shared/types.js';
import { BOGGLE } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { generateGrid, findAllWords, validatePath, scoreWord } from './grid.js';

export const boggleService: GameModule = {
  gameType: 'boggle',

  createGame(): GameSession {
    const grid = generateGrid();
    const validWords = [...findAllWords(grid)]; // array for JSON serialization
    return {
      id: randomUUID(),
      gameType: 'boggle',
      isActive: true,
      isWon: false,
      attempts: 0,
      state: {
        grid,
        foundWords: [],
        totalScore: 0,
        timeLimit: BOGGLE.TIME_LIMIT,
        startedAt: new Date().toISOString(),
        validWords,
      } as BoggleState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as BoggleState;

    // Time check
    const elapsed = (Date.now() - new Date(state.startedAt).getTime()) / 1000;
    if (elapsed > state.timeLimit) {
      throw new AppError('TIME_EXPIRED', '제한 시간이 종료되었습니다');
    }

    // Parse input: "WORD:r0c0,r1c1,..." or just "WORD"
    const colonIdx = input.indexOf(':');
    const word = (colonIdx >= 0 ? input.slice(0, colonIdx) : input).toUpperCase().trim();
    const pathStr = colonIdx >= 0 ? input.slice(colonIdx + 1) : '';

    const path: BoggleCell[] = pathStr
      ? pathStr.split(',').map(p => ({ row: parseInt(p[0]!), col: parseInt(p[1]!) }))
      : [];

    if (word.length < BOGGLE.MIN_WORD_LENGTH) {
      throw new AppError('TOO_SHORT', `최소 ${BOGGLE.MIN_WORD_LENGTH}글자 이상 입력하세요`);
    }

    const validSet = new Set(state.validWords);
    if (!validSet.has(word)) {
      throw new AppError('INVALID_WORD', '이 격자에서 만들 수 없는 단어입니다');
    }

    if (state.foundWords.includes(word)) {
      throw new AppError('ALREADY_FOUND', '이미 찾은 단어입니다');
    }

    if (path.length > 0 && !validatePath(path, word, state.grid)) {
      throw new AppError('INVALID_PATH', '유효하지 않은 경로입니다');
    }

    const score = scoreWord(word);
    state.foundWords.push(word);
    state.totalScore += score;
    session.attempts++;
    session.updatedAt = new Date().toISOString();

    return {
      attempt: session.attempts,
      input: word,
      result: {
        word,
        score,
        path,
        totalScore: state.totalScore,
        foundCount: state.foundWords.length,
      },
      isCorrect: true,
      isGameOver: false,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as BoggleState;
    const elapsed = (Date.now() - new Date(state.startedAt).getTime()) / 1000;
    const timeLeft = Math.max(0, state.timeLimit - elapsed);
    return {
      id: session.id,
      gameType: 'boggle',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      grid: state.grid,
      foundWords: state.foundWords,
      totalScore: state.totalScore,
      timeLeft: Math.round(timeLeft),
      timeLimit: state.timeLimit,
      totalValidWords: state.validWords.length,
    };
  },
};
