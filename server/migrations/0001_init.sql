-- One row per user. `rev` grows with every change, phones ask for everything
-- that is newer than the last `rev` they have seen.
CREATE TABLE users (
  uid TEXT PRIMARY KEY,
  rev INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE profiles (
  uid TEXT PRIMARY KEY REFERENCES users (uid),
  gender TEXT,
  exercise_level TEXT,
  measurement_system TEXT,
  weight_kg REAL,
  daily_goal_ml REAL NOT NULL,
  updated_at INTEGER NOT NULL,
  rev INTEGER NOT NULL
) WITHOUT ROWID;

-- The ids are created on the phones and only unique per user.
-- Removed drinks stay as an empty row, so that no other phone brings them back.
CREATE TABLE drinks (
  uid TEXT NOT NULL REFERENCES users (uid),
  id TEXT NOT NULL,
  type_id INTEGER NOT NULL,
  quantity_ml REAL NOT NULL,
  drunk_at INTEGER NOT NULL,
  removed INTEGER NOT NULL DEFAULT 0,
  rev INTEGER NOT NULL,
  PRIMARY KEY (uid, id)
) WITHOUT ROWID;

CREATE INDEX drinks_by_rev ON drinks (uid, rev);

-- A login token stays valid for up to an hour after the account was deleted.
-- Until then, a second phone must not upload the data again.
CREATE TABLE deleted_accounts (
  uid TEXT PRIMARY KEY,
  deleted_at INTEGER NOT NULL
) WITHOUT ROWID;
