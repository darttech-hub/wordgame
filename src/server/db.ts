import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { SERVER } from '../shared/constants.js';

let _db: Database.Database | null = null;
let _dbPath: string = SERVER.DB_PATH;

/** 테스트용: DB 경로를 재설정하고 기존 커넥션을 닫는다. */
export function setDbPath(path: string): void {
  _db?.close();
  _db = null;
  _dbPath = path;
}

export function closeDb(): void {
  _db?.close();
  _db = null;
}

export function getDb(): Database.Database {
  if (!_db) {
    if (_dbPath !== ':memory:') {
      mkdirSync(dirname(resolve(_dbPath)), { recursive: true });
    }
    _db = new Database(_dbPath);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    migrate(_db);
  }
  return _db;
}

const VIEWS = `
  CREATE VIEW IF NOT EXISTS game_stats AS
  SELECT
    game_type,
    COUNT(*) as total_games,
    SUM(CASE WHEN is_won = 1 THEN 1 ELSE 0 END) as won_games,
    ROUND(AVG(CASE WHEN is_won = 1 THEN attempts END), 1) as avg_attempts,
    MIN(CASE WHEN is_won = 1 THEN attempts END) as best_attempts,
    ROUND(SUM(CASE WHEN is_won = 1 THEN 1.0 ELSE 0 END) / COUNT(*) * 100, 1) as win_rate
  FROM games
  WHERE is_active = 0
  GROUP BY game_type;

  CREATE VIEW IF NOT EXISTS player_rankings AS
  SELECT
    p.id   AS player_id,
    p.name AS player_name,
    g.game_type,
    COUNT(*)   AS total_games,
    SUM(CASE WHEN g.is_won = 1 THEN 1 ELSE 0 END) AS won_games,
    ROUND(SUM(CASE WHEN g.is_won = 1 THEN 1.0 ELSE 0 END) / COUNT(*) * 100, 1) AS win_rate,
    ROUND(AVG(CASE WHEN g.is_won = 1 THEN g.attempts END), 1) AS avg_attempts,
    MIN(CASE WHEN g.is_won = 1 THEN g.attempts END) AS best_attempts
  FROM players p
  JOIN games g ON g.player_id = p.id
  WHERE g.is_active = 0
  GROUP BY p.id, g.game_type;
`;

function migrate(db: Database.Database): void {
  // 기본 테이블 생성 (game_type에 CHECK 제약 없음 — 타입 안전성은 TypeScript가 보장)
  db.exec(`
    CREATE TABLE IF NOT EXISTS players (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS games (
      id          TEXT PRIMARY KEY,
      game_type   TEXT NOT NULL,
      state       TEXT NOT NULL,
      is_active   INTEGER NOT NULL DEFAULT 1,
      is_won      INTEGER NOT NULL DEFAULT 0,
      attempts    INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS guesses (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id     TEXT NOT NULL REFERENCES games(id),
      attempt     INTEGER NOT NULL,
      input       TEXT NOT NULL,
      result      TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  db.exec(VIEWS);

  // ── 기존 DB 컬럼 마이그레이션 ─────────────────────────────────────────────
  const columns = db.pragma('table_info(games)') as Array<{ name: string }>;

  if (!columns.some(c => c.name === 'player_id')) {
    db.exec('ALTER TABLE games ADD COLUMN player_id TEXT REFERENCES players(id)');
  }

  // ── CHECK 제약 제거 마이그레이션 (기존 DB 대응, 1회만 실행) ──────────────
  // 과거 버전의 DB는 game_type에 CHECK 제약이 있어 새 게임 추가 시 테이블 재생성이 필요했음.
  // 이 블록이 한 번 실행되면 이후 게임 추가 시 db.ts를 수정할 필요가 없어짐.
  const tableInfo = db.prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='games'"
  ).get() as { sql: string } | undefined;

  if (tableInfo?.sql.includes('CHECK')) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DROP VIEW IF EXISTS game_stats;
      DROP VIEW IF EXISTS player_rankings;
      CREATE TABLE games_new (
        id          TEXT PRIMARY KEY,
        game_type   TEXT NOT NULL,
        state       TEXT NOT NULL,
        is_active   INTEGER NOT NULL DEFAULT 1,
        is_won      INTEGER NOT NULL DEFAULT 0,
        attempts    INTEGER NOT NULL DEFAULT 0,
        player_id   TEXT REFERENCES players(id),
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO games_new SELECT id, game_type, state, is_active, is_won, attempts, player_id, created_at, updated_at FROM games;
      DROP TABLE games;
      ALTER TABLE games_new RENAME TO games;
      PRAGMA foreign_keys = ON;
    `);
    db.exec(VIEWS);
  }
}
