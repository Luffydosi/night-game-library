-- Night Game Library D1 SQLite Schema (SPEC.md §2.2)

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,          -- normalized lowercase [a-z0-9_-]{2,24}
  display_name TEXT NOT NULL,
  pass_hash TEXT NOT NULL,                -- base64 PBKDF2-SHA256 derived key
  salt TEXT NOT NULL,                     -- base64 16-byte salt
  avatar TEXT NOT NULL,                   -- shape+color token e.g. "coral-circle"
  recovery_hash TEXT NOT NULL,            -- salted SHA-256 / HMAC-SHA256 hash of printed recovery code
  recovery_salt TEXT NOT NULL,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,-- epoch ms
  created_at INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,            -- SHA-256 hex of opaque random token
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,            -- now + 90 days (7,776,000,000 ms)
  device_name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE invites (
  code_hash TEXT PRIMARY KEY,             -- SHA-256 hex of one-time invite code
  created_by TEXT REFERENCES users(id),
  used_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL,
  used_at INTEGER
);

CREATE TABLE matches (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL,
  settings_json TEXT NOT NULL,
  scores_json TEXT NOT NULL,              -- Record<userId, number>
  night_points_json TEXT NOT NULL,        -- Record<userId, number>
  played_at INTEGER NOT NULL
);
CREATE INDEX idx_matches_played ON matches(played_at DESC);

CREATE TABLE cards (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL,                     -- slug e.g. 'truth-or-dare'
  level TEXT NOT NULL CHECK (level IN ('easy','medium','hard','wild')),
  mode TEXT NOT NULL CHECK (mode IN ('veg','nonveg')),
  kind TEXT NOT NULL CHECK (kind IN ('truth','dare','prompt')),
  text TEXT NOT NULL,
  norm_text TEXT NOT NULL,                -- trim + collapse whitespace + lowercase
  author_id TEXT REFERENCES users(id),    -- NULL for built-in pack cards
  is_reserve INTEGER NOT NULL DEFAULT 0,  -- 0 = active bank, 1 = reserve pool
  created_at INTEGER NOT NULL,
  UNIQUE(game, level, mode, kind, norm_text),
  CHECK (level != 'wild' OR mode = 'nonveg')
);
CREATE INDEX idx_cards_lookup ON cards(game, level, mode, kind, is_reserve);

CREATE TABLE card_seen (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, card_id)
);

CREATE TABLE card_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  match_id TEXT,
  played_at INTEGER NOT NULL
);

CREATE TABLE custom_games (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rules_text TEXT NOT NULL,
  settings_json TEXT NOT NULL,            -- deck type, hand size, hidden/open, turn order, custom card pack
  author_id TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE problem_reports (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL,
  match_id TEXT,
  reporter_id TEXT NOT NULL REFERENCES users(id),
  note TEXT NOT NULL,
  match_log_json TEXT NOT NULL,           -- server move log + redacted summary + client viewport/version meta
  created_at INTEGER NOT NULL
);

CREATE TABLE time_capsules (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  unlock_at INTEGER NOT NULL,             -- server epoch ms (>= created_at + 86,400,000)
  status TEXT NOT NULL CHECK (status IN ('locked','opened','deleted')),
  delete_votes_json TEXT NOT NULL DEFAULT '[]', -- user_ids agreeing to delete before unlock
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL
);

CREATE TABLE capsule_entries (
  id TEXT PRIMARY KEY,
  capsule_id TEXT NOT NULL REFERENCES time_capsules(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('letter','prediction')),
  content_json TEXT NOT NULL,             -- hidden until server now >= unlock_at; up to 5 predictions
  created_at INTEGER NOT NULL
);

CREATE TABLE memory_album (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  entries_json TEXT NOT NULL,             -- anonymized/attributed answers saved only when all authors agree
  approved_by_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
