import { describe, it, expect } from 'vitest';
import { connectionsService } from '../../src/server/games/connections/connections.service.js';
import { AppError } from '../../src/shared/errors.js';
import type { ConnectionsState } from '../../src/shared/types.js';
import { CONNECTIONS } from '../../src/shared/constants.js';

function expectCode(fn: () => unknown, code: string) {
  let thrown: unknown;
  try {
    fn();
  } catch (e) {
    thrown = e;
  }
  expect(thrown).toBeInstanceOf(AppError);
  expect((thrown as AppError).code).toBe(code);
}

describe('connectionsService', () => {
  describe('createGame()', () => {
    it('16개의 shuffledWords를 반환한다', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      expect(state.shuffledWords).toHaveLength(16);
    });

    it('attemptsLeft = 4', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      expect(state.attemptsLeft).toBe(CONNECTIONS.MAX_ATTEMPTS);
    });

    it('solvedGroups = []', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      expect(state.solvedGroups).toEqual([]);
    });

    it('4개 그룹이 모두 solved=false', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      expect(state.groups).toHaveLength(4);
      state.groups.forEach(g => expect(g.solved).toBe(false));
    });

    it('isActive=true, isWon=false', () => {
      const session = connectionsService.createGame();
      expect(session.isActive).toBe(true);
      expect(session.isWon).toBe(false);
      expect(session.gameType).toBe('connections');
    });
  });

  describe('submitGuess() — 정상 케이스', () => {
    it('정답 그룹 제출 → correct=true, category/color 반환', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const group = state.groups[0]!;
      const input = group.words.join(',');
      const result = connectionsService.submitGuess(session, input);
      expect(result.isCorrect).toBe(true);
      expect(result.result['correct']).toBe(true);
      expect(result.result['category']).toBe(group.category);
      expect(result.result['color']).toBe(group.color);
      expect(result.result['oneAway']).toBe(false);
    });

    it('정답 후 solvedGroups에 category 추가됨', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const group = state.groups[0]!;
      connectionsService.submitGuess(session, group.words.join(','));
      expect(state.solvedGroups).toContain(group.category);
    });

    it('4개 그룹 모두 정답 → isActive=false, isWon=true', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      state.groups.forEach(group => {
        connectionsService.submitGuess(session, group.words.join(','));
      });
      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(true);
    });
  });

  describe('submitGuess() — 오답 케이스', () => {
    it('오답 제출 → correct=false, attemptsLeft 감소', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      // Mix words from different groups
      const words = [
        state.groups[0]!.words[0]!,
        state.groups[1]!.words[0]!,
        state.groups[2]!.words[0]!,
        state.groups[3]!.words[0]!,
      ];
      const result = connectionsService.submitGuess(session, words.join(','));
      expect(result.isCorrect).toBe(false);
      expect(result.result['correct']).toBe(false);
      expect(state.attemptsLeft).toBe(CONNECTIONS.MAX_ATTEMPTS - 1);
    });

    it('4회 오답 → isActive=false, isWon=false', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      // Create 4 wrong guesses
      for (let i = 0; i < 4; i++) {
        if (!session.isActive) break;
        const words = [
          state.groups[0]!.words[0]!,
          state.groups[1]!.words[0]!,
          state.groups[2]!.words[0]!,
          state.groups[3]!.words[0]!,
        ];
        connectionsService.submitGuess(session, words.join(','));
      }
      expect(session.isActive).toBe(false);
      expect(session.isWon).toBe(false);
    });
  });

  describe('submitGuess() — One Away', () => {
    it('3개가 같은 그룹이면 oneAway=true', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const group0 = state.groups[0]!;
      const group1 = state.groups[1]!;
      // 3 from group0, 1 from group1
      const words = [
        group0.words[0]!,
        group0.words[1]!,
        group0.words[2]!,
        group1.words[0]!,
      ];
      const result = connectionsService.submitGuess(session, words.join(','));
      expect(result.result['oneAway']).toBe(true);
      expect(result.isCorrect).toBe(false);
    });

    it('2개씩 두 그룹에 걸쳐 있으면 oneAway=false', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const words = [
        state.groups[0]!.words[0]!,
        state.groups[0]!.words[1]!,
        state.groups[1]!.words[0]!,
        state.groups[1]!.words[1]!,
      ];
      const result = connectionsService.submitGuess(session, words.join(','));
      expect(result.result['oneAway']).toBe(false);
    });
  });

  describe('submitGuess() — 오류 케이스', () => {
    it('4개가 아닌 경우 WRONG_COUNT', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const input = state.groups[0]!.words.slice(0, 3).join(',');
      expectCode(() => connectionsService.submitGuess(session, input), 'WRONG_COUNT');
    });

    it('이미 맞힌 그룹의 단어 포함 시 ALREADY_SOLVED', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const group0 = state.groups[0]!;
      // Solve group0
      connectionsService.submitGuess(session, group0.words.join(','));

      // Try to use a word from the solved group
      const words = [
        group0.words[0]!,
        state.groups[1]!.words[0]!,
        state.groups[1]!.words[1]!,
        state.groups[1]!.words[2]!,
      ];
      expectCode(() => connectionsService.submitGuess(session, words.join(',')), 'ALREADY_SOLVED');
    });

    it('게임 종료 후 guess → GAME_ALREADY_ENDED', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      // End game by solving all groups
      state.groups.forEach(group => {
        if (session.isActive) {
          connectionsService.submitGuess(session, group.words.join(','));
        }
      });
      expect(session.isActive).toBe(false);
      const words = ['A', 'B', 'C', 'D'];
      expectCode(() => connectionsService.submitGuess(session, words.join(',')), 'GAME_ALREADY_ENDED');
    });
  });

  describe('getPublicView()', () => {
    it('shuffledWords, attemptsLeft, solvedGroups, solvedGroupDetails 반환', () => {
      const session = connectionsService.createGame();
      const view = connectionsService.getPublicView(session, []);
      expect(view['shuffledWords']).toBeDefined();
      expect((view['shuffledWords'] as string[]).length).toBe(16);
      expect(view['attemptsLeft']).toBe(4);
      expect(view['solvedGroups']).toEqual([]);
      expect(view['solvedGroupDetails']).toEqual([]);
    });

    it('정답 후 solvedGroupDetails에 그룹 추가됨', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      const group = state.groups[0]!;
      connectionsService.submitGuess(session, group.words.join(','));
      const view = connectionsService.getPublicView(session, []);
      const details = view['solvedGroupDetails'] as { category: string }[];
      expect(details).toHaveLength(1);
      expect(details[0]!.category).toBe(group.category);
    });

    it('게임 종료 전에는 allGroups가 undefined', () => {
      const session = connectionsService.createGame();
      const view = connectionsService.getPublicView(session, []);
      expect(view['allGroups']).toBeUndefined();
    });

    it('게임 종료 후에는 allGroups가 공개됨', () => {
      const session = connectionsService.createGame();
      const state = session.state as ConnectionsState;
      state.groups.forEach(group => {
        connectionsService.submitGuess(session, group.words.join(','));
      });
      const view = connectionsService.getPublicView(session, []);
      expect(view['allGroups']).toBeDefined();
      expect((view['allGroups'] as unknown[]).length).toBe(4);
    });
  });
});
