import { getDb } from '../db.js';
import type { Player, PlayerRankingEntry, GameType } from '../../shared/types.js';

interface PlayerRow {
  id: string;
  name: string;
  created_at: string;
}

interface RankingRow {
  player_id: string;
  player_name: string;
  game_type: GameType;
  total_games: number;
  won_games: number;
  win_rate: number;
  avg_attempts: number | null;
  best_attempts: number | null;
}

function rowToPlayer(row: PlayerRow): Player {
  return { id: row.id, name: row.name, createdAt: row.created_at };
}

export class PlayerRepository {
  findById(id: string): Player | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM players WHERE id = ?').get(id) as PlayerRow | undefined;
    return row ? rowToPlayer(row) : null;
  }

  findByName(name: string): Player | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM players WHERE name = ?').get(name) as PlayerRow | undefined;
    return row ? rowToPlayer(row) : null;
  }

  create(id: string, name: string): Player {
    const db = getDb();
    db.prepare('INSERT INTO players (id, name) VALUES (?, ?)').run(id, name);
    return rowToPlayer({ id, name, created_at: new Date().toISOString() });
  }

  getRankings(gameType: GameType, limit = 20): PlayerRankingEntry[] {
    const db = getDb();
    const rows = db.prepare(`
      SELECT * FROM player_rankings
      WHERE game_type = ?
      ORDER BY win_rate DESC, avg_attempts ASC NULLS LAST, total_games DESC
      LIMIT ?
    `).all(gameType, limit) as RankingRow[];

    return rows.map((r, idx) => ({
      rank: idx + 1,
      playerId: r.player_id,
      playerName: r.player_name,
      totalGames: r.total_games,
      wonGames: r.won_games,
      winRate: r.win_rate,
      avgAttempts: r.avg_attempts,
      bestAttempts: r.best_attempts,
    }));
  }
}
