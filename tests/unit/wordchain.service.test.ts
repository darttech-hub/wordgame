import { describe, it, expect } from 'vitest';
import { wordChainService } from '../../src/server/games/wordchain/wordchain.service.js';
import { CHAIN_WORD_SET } from '../../src/server/games/wordchain/words.js';
import { AppError } from '../../src/shared/errors.js';
import type { WordChainState } from '../../src/shared/types.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try { fn(); } catch (e) { thrown = e; }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('WordChainService', () => {
  describe('createGame()', () => {
    it('게임 세션을 생성한다', () => {
      const session = wordChainService.createGame();
      expect(session.gameType).toBe('wordchain');
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.attempts).toBe(0);
    });

    it('startWord가 CHAIN_WORD_SET에 있다', () => {
      const session = wordChainService.createGame();
      const state = session.state as WordChainState;
      expect(CHAIN_WORD_SET.has(state.startWord)).toBe(true);
    });

    it('usedWords에 startWord가 포함된다', () => {
      const session = wordChainService.createGame();
      const state = session.state as WordChainState;
      expect(state.usedWords).toContain(state.startWord);
    });

    it('chainLength가 0이다', () => {
      const session = wordChainService.createGame();
      const state = session.state as WordChainState;
      expect(state.chainLength).toBe(0);
    });

    it('startWord가 Q나 X로 끝나지 않는다', () => {
      for (let i = 0; i < 20; i++) {
        const session = wordChainService.createGame();
        const state = session.state as WordChainState;
        const last = state.startWord[state.startWord.length - 1]!;
        expect(['Q', 'X']).not.toContain(last);
      }
    });
  });

  describe('submitGuess()', () => {
    function makeSession(lastWord: string, usedWords: string[] = [lastWord]) {
      const session = wordChainService.createGame();
      const state = session.state as WordChainState;
      state.lastWord = lastWord;
      state.usedWords = usedWords;
      state.lastGuessAt = new Date().toISOString();
      return session;
    }

    it('정상 체인: chainLength가 증가하고 lastWord가 업데이트된다', () => {
      // CRANE → E로 시작하는 단어 찾기
      const session = makeSession('CRANE');
      // E로 시작하는 단어를 CHAIN_WORD_SET에서 찾기
      const nextWord = [...CHAIN_WORD_SET].find(w => w[0] === 'E' && w.length >= 3)!;
      const result = wordChainService.submitGuess(session, nextWord);
      const state = session.state as WordChainState;
      expect(result.isCorrect).toBe(true);
      expect(state.chainLength).toBe(1);
      expect(state.lastWord).toBe(nextWord);
      expect(state.usedWords).toContain(nextWord);
    });

    it('chainLength가 누적된다', () => {
      const session = makeSession('CRANE');
      const eWord = [...CHAIN_WORD_SET].find(w => w[0] === 'E' && w.length >= 3)!;
      wordChainService.submitGuess(session, eWord);
      const lastLetter = eWord[eWord.length - 1]!;
      const nextWord = [...CHAIN_WORD_SET].find(w => w[0] === lastLetter && w !== eWord && w.length >= 3)!;
      if (nextWord) {
        wordChainService.submitGuess(session, nextWord);
        const state = session.state as WordChainState;
        expect(state.chainLength).toBe(2);
      }
    });

    it('체인 규칙 위반: CHAIN_BROKEN 에러', () => {
      const session = makeSession('CRANE'); // E로 시작해야 함
      expectCode(() => wordChainService.submitGuess(session, 'APPLE'), 'CHAIN_BROKEN');
    });

    it('중복 단어: ALREADY_USED 에러', () => {
      const session = makeSession('CRANE', ['CRANE']);
      // E로 시작하는 단어를 한 번 쓴 후 다시 사용
      const eWord = [...CHAIN_WORD_SET].find(w => w[0] === 'E' && w.length >= 3)!;
      const state = session.state as WordChainState;
      state.usedWords.push(eWord);
      expectCode(() => wordChainService.submitGuess(session, eWord), 'ALREADY_USED');
    });

    it('유효하지 않은 단어: INVALID_WORD 에러', () => {
      const session = makeSession('CRANE');
      expectCode(() => wordChainService.submitGuess(session, 'EXXXXX'), 'INVALID_WORD');
    });

    it('너무 짧은 단어: TOO_SHORT 에러', () => {
      const session = makeSession('CRANE');
      expectCode(() => wordChainService.submitGuess(session, 'EE'), 'TOO_SHORT');
    });

    it('타임아웃: TIME_OVER 에러', () => {
      const session = makeSession('CRANE');
      const state = session.state as WordChainState;
      // 31초 전으로 조작
      state.lastGuessAt = new Date(Date.now() - 31_000).toISOString();
      expectCode(() => wordChainService.submitGuess(session, 'EAGLE'), 'TIME_OVER');
    });
  });

  describe('getPublicView()', () => {
    it('timeLeft가 올바르게 계산된다', () => {
      const session = wordChainService.createGame();
      const state = session.state as WordChainState;
      state.lastGuessAt = new Date(Date.now() - 5_000).toISOString(); // 5초 전
      const view = wordChainService.getPublicView(session, []);
      expect(view['timeLeft']).toBeLessThanOrEqual(25);
      expect(view['timeLeft']).toBeGreaterThanOrEqual(24);
    });

    it('필수 필드를 포함한다', () => {
      const session = wordChainService.createGame();
      const view = wordChainService.getPublicView(session, []);
      expect(view).toHaveProperty('id');
      expect(view).toHaveProperty('startWord');
      expect(view).toHaveProperty('lastWord');
      expect(view).toHaveProperty('nextStartLetter');
      expect(view).toHaveProperty('chainLength');
      expect(view).toHaveProperty('usedWords');
      expect(view).toHaveProperty('timeLeft');
    });
  });
});
