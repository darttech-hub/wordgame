import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, SpellingBeeState, GuessRow } from '../../../shared/types.js';
import { SPELLINGBEE } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { CURATED_LETTER_SETS } from './letterSets.js';
import { SPELLING_BEE_WORDS } from './words.js';

// ─── 레벨 계산 ────────────────────────────────────────────────────────────────

export function computeLevel(totalScore: number, maxScore: number): string {
  if (maxScore === 0) return 'Beginner';
  const ratio = totalScore / maxScore;
  const thresholds = SPELLINGBEE.LEVEL_THRESHOLDS;
  const levels = Object.entries(thresholds).reverse() as [string, number][];
  for (const [level, threshold] of levels) {
    if (ratio >= threshold) return level;
  }
  return 'Beginner';
}

// ─── 단어 점수 계산 ───────────────────────────────────────────────────────────

export function scoreWord(word: string, allLetters: string[]): number {
  if (word.length === 4) return 1;
  const isPangram = allLetters.every(l => word.includes(l));
  return word.length + (isPangram ? 7 : 0);
}

// ─── 유효 단어 계산 ───────────────────────────────────────────────────────────

export function computeValidWords(center: string, allLetters: string[]): string[] {
  const letterSet = new Set(allLetters);
  return SPELLING_BEE_WORDS.filter(word =>
    word.length >= SPELLINGBEE.MIN_WORD_LENGTH &&
    word.includes(center) &&
    [...word].every(c => letterSet.has(c)),
  );
}

// ─── letter set 선택 ──────────────────────────────────────────────────────────

function selectLetterSet(): { center: string; outer: string[] } {
  // validWords가 최소 5개 이상인 set 선택 시도
  const shuffled = [...CURATED_LETTER_SETS].sort(() => Math.random() - 0.5);
  for (const set of shuffled) {
    const allLetters = [set.center, ...set.outer];
    const validWords = computeValidWords(set.center, allLetters);
    if (validWords.length >= 5) {
      return set;
    }
  }
  // fallback: 첫 번째 set
  return CURATED_LETTER_SETS[0]!;
}

// ─── GameModule 구현 ──────────────────────────────────────────────────────────

export const spellingBeeService: GameModule = {
  gameType: 'spellingbee',

  createGame(): GameSession {
    const { center, outer } = selectLetterSet();
    const allLetters = [center, ...outer];
    const validWords = computeValidWords(center, allLetters);
    const pangrams = validWords.filter(w => allLetters.every(l => w.includes(l)));
    const maxScore = validWords.reduce((sum, w) => sum + scoreWord(w, allLetters), 0);

    const state: SpellingBeeState = {
      centerLetter: center,
      outerLetters: outer,
      allLetters,
      validWords,
      foundWords: [],
      totalScore: 0,
      maxScore,
      pangrams,
    };

    return {
      id: randomUUID(),
      gameType: 'spellingbee',
      isActive: true,
      isWon: false,
      attempts: 0,
      state,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as SpellingBeeState;
    const word = input.trim().toUpperCase();

    if (word.length < SPELLINGBEE.MIN_WORD_LENGTH) {
      throw new AppError('TOO_SHORT', `최소 ${SPELLINGBEE.MIN_WORD_LENGTH}글자 이상 입력하세요`);
    }
    if (!word.includes(state.centerLetter)) {
      throw new AppError('MISSING_CENTER', `중앙 글자(${state.centerLetter})를 포함해야 합니다`);
    }
    const letterSet = new Set(state.allLetters);
    if ([...word].some(c => !letterSet.has(c))) {
      throw new AppError('INVALID_LETTERS', '사용할 수 없는 글자가 포함되어 있습니다');
    }
    if (state.foundWords.includes(word)) {
      throw new AppError('ALREADY_FOUND', '이미 찾은 단어입니다');
    }
    if (!state.validWords.includes(word)) {
      throw new AppError('NOT_A_WORD', '유효하지 않은 단어입니다');
    }

    const score = scoreWord(word, state.allLetters);
    const isPangram = state.pangrams.includes(word);
    state.foundWords.push(word);
    state.totalScore += score;
    session.attempts++;

    const level = computeLevel(state.totalScore, state.maxScore);

    return {
      attempt: session.attempts,
      input: word,
      result: { word, score, isPangram, totalScore: state.totalScore, level },
      isCorrect: true,
      isGameOver: false,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as SpellingBeeState;
    const level = computeLevel(state.totalScore, state.maxScore);
    return {
      id: session.id,
      gameType: 'spellingbee',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      centerLetter: state.centerLetter,
      outerLetters: state.outerLetters,
      foundWords: state.foundWords,
      totalScore: state.totalScore,
      maxScore: state.maxScore,
      level,
      validWordCount: state.validWords.length,
      createdAt: session.createdAt,
    };
  },
};
