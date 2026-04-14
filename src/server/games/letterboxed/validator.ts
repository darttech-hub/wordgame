import type { LetterboxedSide } from '../../../shared/types.js';
import { LETTERBOXED } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';

export function validateWord(
  word: string,
  letterSideMap: Record<string, LetterboxedSide>,
  allLetters: string[],
  chain: string[],
): void {
  if (word.length < LETTERBOXED.MIN_WORD_LENGTH) {
    throw new AppError('TOO_SHORT', `최소 ${LETTERBOXED.MIN_WORD_LENGTH}글자 이상 입력하세요`);
  }

  for (const c of word) {
    if (!allLetters.includes(c)) {
      throw new AppError('INVALID_LETTERS', `'${c}'는 퍼즐에 없는 글자입니다`);
    }
  }

  if (chain.length > 0) {
    const prevWord = chain[chain.length - 1]!;
    const required = prevWord[prevWord.length - 1]!;
    if (word[0] !== required) {
      throw new AppError('CHAIN_START_MISMATCH', `'${required}'로 시작해야 합니다`);
    }
  }

  for (let i = 0; i < word.length - 1; i++) {
    const sideA = letterSideMap[word[i]!];
    const sideB = letterSideMap[word[i + 1]!];
    if (sideA && sideB && sideA === sideB) {
      throw new AppError('SAME_SIDE', `'${word[i]}'와 '${word[i + 1]}'은 같은 면에 있습니다`);
    }
  }
}
