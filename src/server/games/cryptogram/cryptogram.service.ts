import { randomUUID } from 'crypto';
import type { GameModule, GameSession, GuessResult, GuessRow } from '../../../shared/types.js';
import type { CryptogramState } from '../../../shared/types.js';
import { CRYPTOGRAM } from '../../../shared/constants.js';
import { AppError } from '../../../shared/errors.js';
import { QUOTES } from './quotes.js';
import { generateCipher, encrypt, invertCipher } from './cipher.js';

export const cryptogramService: GameModule = {
  gameType: 'cryptogram',

  createGame(): GameSession {
    const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)]!;
    const cipher = generateCipher(); // plain → encrypted
    const cipherText = encrypt(quote.text, cipher);
    const cipherToPlain = invertCipher(cipher); // encrypted → plain
    const uniqueCipherLetters = [
      ...new Set(cipherText.split('').filter(c => /[A-Z]/.test(c))),
    ].sort();

    return {
      id: randomUUID(),
      gameType: 'cryptogram',
      isActive: true,
      isWon: false,
      attempts: 0,
      state: {
        cipherText,
        plainText: quote.text.toUpperCase(),
        cipherToPlain,
        playerMapping: {},
        revealedLetters: [],
        hintCount: CRYPTOGRAM.MAX_HINTS,
        maxHints: CRYPTOGRAM.MAX_HINTS,
        uniqueCipherLetters,
      } as CryptogramState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  submitGuess(session: GameSession, input: string): GuessResult {
    const state = session.state as CryptogramState;

    // input: "A=T"
    const match = input.match(/^([A-Za-z])=([A-Za-z])$/);
    if (!match) throw new AppError('INVALID_INPUT', '형식: "A=T" (암호글자=원래글자)');

    const cipherLetter = match[1]!.toUpperCase();
    const plainLetter = match[2]!.toUpperCase();

    if (!state.uniqueCipherLetters.includes(cipherLetter)) {
      throw new AppError('INVALID_MAPPING', '암호문에 없는 글자입니다');
    }

    // Check if plainLetter already assigned to a different revealed cipher letter
    const conflict = state.revealedLetters.find(
      cl => cl !== cipherLetter && state.cipherToPlain[cl] === plainLetter,
    );
    if (conflict) {
      throw new AppError('INVALID_MAPPING', `'${plainLetter}'는 이미 다른 글자에 할당되었습니다`);
    }

    state.playerMapping[cipherLetter] = plainLetter;
    session.attempts++;
    session.updatedAt = new Date().toISOString();

    const isSolved = state.uniqueCipherLetters.every(
      cl => state.playerMapping[cl] === state.cipherToPlain[cl],
    );

    if (isSolved) {
      session.isActive = false;
      session.isWon = true;
    }

    return {
      attempt: session.attempts,
      input,
      result: {
        cipherLetter,
        plainLetter,
        isCorrect: state.cipherToPlain[cipherLetter] === plainLetter,
        filledCount: Object.keys(state.playerMapping).length,
        totalCount: state.uniqueCipherLetters.length,
        isSolved,
      },
      isCorrect: true,
      isGameOver: isSolved,
    };
  },

  getPublicView(session: GameSession, _guesses: GuessRow[]): Record<string, unknown> {
    const state = session.state as CryptogramState;
    return {
      id: session.id,
      gameType: 'cryptogram',
      isActive: session.isActive,
      isWon: session.isWon,
      attempts: session.attempts,
      cipherText: state.cipherText,
      playerMapping: state.playerMapping,
      revealedLetters: state.revealedLetters,
      hintCount: state.hintCount,
      uniqueCipherLetters: state.uniqueCipherLetters,
      filledCount: Object.keys(state.playerMapping).length,
      totalCount: state.uniqueCipherLetters.length,
      solution: !session.isActive ? state.plainText : undefined,
    };
  },
};
