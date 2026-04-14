import { getDb } from '../db.js';
import type { GameSession, GameStats, GameType, GameRow, GuessRow } from '../../shared/types.js';

function rowToSession(row: GameRow): GameSession {
  return {
    id: row.id,
    gameType: row.game_type,
    isActive: row.is_active === 1,
    isWon: row.is_won === 1,
    attempts: row.attempts,
    state: JSON.parse(row.state) as unknown,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class GameRepository {
  findById(id: string): GameSession | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM games WHERE id = ?').get(id) as GameRow | undefined;
    return row ? rowToSession(row) : null;
  }

  save(session: GameSession, playerId?: string | null): void {
    const db = getDb();
    db.prepare(`
      INSERT INTO games (id, game_type, state, is_active, is_won, attempts, player_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        state      = excluded.state,
        is_active  = excluded.is_active,
        is_won     = excluded.is_won,
        attempts   = excluded.attempts,
        updated_at = datetime('now')
    `).run(
      session.id,
      session.gameType,
      JSON.stringify(session.state as Record<string, unknown>),
      session.isActive ? 1 : 0,
      session.isWon ? 1 : 0,
      session.attempts,
      playerId ?? null,
      session.createdAt,
    );
  }

  saveGuess(
    gameId: string,
    attempt: number,
    input: string,
    result: Record<string, unknown>,
  ): void {
    const db = getDb();
    db.prepare(`
      INSERT INTO guesses (game_id, attempt, input, result)
      VALUES (?, ?, ?, ?)
    `).run(gameId, attempt, input, JSON.stringify(result));
  }

  findGuesses(gameId: string): GuessRow[] {
    const db = getDb();
    return db
      .prepare('SELECT * FROM guesses WHERE game_id = ? ORDER BY attempt ASC')
      .all(gameId) as GuessRow[];
  }

  getStats(gameType?: GameType): GameStats[] {
    const db = getDb();
    const rows = gameType
      ? db.prepare('SELECT * FROM game_stats WHERE game_type = ?').all(gameType)
      : db.prepare('SELECT * FROM game_stats').all();

    return (rows as Array<{
      game_type: GameType;
      total_games: number;
      won_games: number;
      avg_attempts: number | null;
      best_attempts: number | null;
      win_rate: number;
    }>).map(r => ({
      gameType: r.game_type,
      totalGames: r.total_games,
      wonGames: r.won_games,
      avgAttempts: r.avg_attempts,
      bestAttempts: r.best_attempts,
      winRate: r.win_rate,
    }));
  }
}
