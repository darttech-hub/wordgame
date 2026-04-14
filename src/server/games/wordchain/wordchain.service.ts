import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, WordChainState, GuessRow } from '../../../shared/types.js';
import { WORDCHAIN } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { CHAIN_WORDS, CHAIN_WORD_SET } from './words.js';

function pickStartWord(): string {
  const candidates = CHAIN_WORDS.filter(
    w =>
      w.length >= WORDCHAIN.MIN_WORD_LENGTH &&
      w.length <= 5 &&
      !(WORDCHAIN.DEAD_END_LETTERS as readonly string[]).includes(w[w.length - 1]!),
  );
  return candidates[Math.floor(Math.random() * candidates.length)]!;
}

export const wordChainService: GameModule = {
  gameType: 'wordchain',

  createGame(): GameSession {
    const startWord = pickStartWord();
    const state: WordChainState = {
      currentWord: startWord,
      lastWord: startWord,
      usedWords: [startWord],
      chainLength: 0,
      timeLimit: WORDCHAIN.TIME_LIMIT,
      lastGuessAt: new Date().toISOString(),
      startWord,
    };
    return {
      id: randomUUID(),
      gameType: 'wordchain',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as WordChainState;
    const word = input.trim().toUpperCase();

    // 시간 초과 검증
    const elapsed = (Date.now() - new Date(state.lastGuessAt).getTime()) / 1000;
    if (elapsed > state.timeLimit) {
      session.isActive = false;
      session.isWon = false;
      throw new AppError('TIME_OVER', `${state.timeLimit}초가 초과되었습니다`, 409);
    }

    if (word.length < WORDCHAIN.MIN_WORD_LENGTH) {
      throw new AppError('TOO_SHORT', `최소 ${WORDCHAIN.MIN_WORD_LENGTH}글자 이상 입력하세요`);
    }

    const requiredFirst = state.lastWord[state.lastWord.length - 1]!;
    if (word[0] !== requiredFirst) {
      throw new AppError('CHAIN_BROKEN', `'${requiredFirst}'로 시작해야 합니다`);
    }

    if (state.usedWords.includes(word)) {
      throw new AppError('ALREADY_USED', '이미 사용한 단어입니다');
    }

    if (!CHAIN_WORD_SET.has(word)) {
      throw new AppError('INVALID_WORD', '유효하지 않은 단어입니다');
    }

    state.usedWords.push(word);
    state.lastWord = word;
    state.chainLength++;
    state.lastGuessAt = new Date().toISOString();
    session.attempts++;

    const nextStartLetter = word[word.length - 1]!;

    return {
      attempt: session.attempts,
      input: word,
      result: {
        word,
        nextStartLetter,
        chainLength: state.chainLength,
        usedWords: state.usedWords,
      },
      isCorrect: true,
      isGameOver: false,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as WordChainState;
    const elapsed = (Date.now() - new Date(state.lastGuessAt).getTime()) / 1000;
    const timeLeft = Math.max(0, state.timeLimit - elapsed);
    return {
      id: session.id,
      gameType: 'wordchain',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      startWord: state.startWord,
      lastWord: state.lastWord,
      nextStartLetter: state.lastWord[state.lastWord.length - 1],
      chainLength: state.chainLength,
      usedWords: state.usedWords,
      timeLeft: Math.round(timeLeft),
      timeLimit: state.timeLimit,
      createdAt: session.createdAt,
    };
  },
};
