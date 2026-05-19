export function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS players (
      id         TEXT    PRIMARY KEY,
      name       TEXT    NOT NULL,
      country    TEXT    NOT NULL,
      gender     TEXT    NOT NULL,
      age_group  TEXT    NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS scores (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      player_id    TEXT    NOT NULL REFERENCES players(id),
      score        INTEGER NOT NULL CHECK(score >= 0),
      submitted_at INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE INDEX IF NOT EXISTS idx_scores_score  ON scores(score DESC);
    CREATE INDEX IF NOT EXISTS idx_scores_player ON scores(player_id);
    CREATE INDEX IF NOT EXISTS idx_players_created ON players(created_at);
  `)
}
