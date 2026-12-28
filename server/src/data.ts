import { HttpError } from "./errors";
import { type Drink, type Profile, type SyncInput } from "./input";
import { formatDay, toDay } from "./time";

/** Login tokens stay valid for an hour, some more time for wrong clocks */
const DELETION_LOCK = 2 * 60 * 60 * 1000;

export interface SyncResult {
  rev: number;
  drinks: Drink[];
  removed: string[];
  profile: Profile | null;
  rejected: string[];
  /** The server lost data the phone had already sent, so it has to send everything again */
  reset: boolean;
}

/**
 * Saves the changes of a phone and returns everything it does not know yet.
 *
 * All statements run in one transaction. Repeating a request changes nothing,
 * so the phone can simply send it again if the answer got lost.
 */
export const sync = async (
  db: D1Database,
  uid: string,
  { since, from, add, remove, profile, rejected }: SyncInput
): Promise<SyncResult> => {
  const now = Date.now();
  const lockedSince = now - DELETION_LOCK;
  const today = formatDay(toDay(now));
  const state = await db
    .prepare(
      `SELECT (SELECT rev FROM users WHERE uid = ?1) AS rev,
         (SELECT last_seen_day FROM users WHERE uid = ?1) AS lastSeenDay,
         EXISTS (SELECT 1 FROM deleted_accounts WHERE uid = ?1 AND deleted_at > ?2) AS deleted`
    )
    .bind(uid, lockedSince)
    .first<{ rev: number | null; lastSeenDay: string | null; deleted: number }>();
  if (state?.deleted) throw new HttpError(410, "account_deleted");

  // Only possible after a backup was restored: the phone needs everything again
  const reset = since > (state?.rev ?? 0);
  const known = reset ? 0 : since;

  const changes: D1PreparedStatement[] = [];

  if (add.length > 0 || remove.length > 0 || profile) {
    // Without this row the other statements fail and nothing is saved, in case
    // the account gets deleted between the check above and this transaction
    changes.push(
      db
        .prepare(
          `INSERT INTO users (uid, rev, created_at, last_seen_day)
           SELECT ?1, 1, ?3, ?4 WHERE NOT EXISTS (
             SELECT 1 FROM deleted_accounts WHERE uid = ?1 AND deleted_at > ?2
           )
           ON CONFLICT (uid) DO UPDATE
           SET rev = rev + 1, last_seen_day = excluded.last_seen_day`
        )
        .bind(uid, lockedSince, now, today)
    );
  } else if (state?.rev && state.lastSeenDay !== today) {
    // At most once a day, most syncs have nothing to save
    changes.push(
      db.prepare("UPDATE users SET last_seen_day = ? WHERE uid = ?").bind(today, uid)
    );
  }
  if (add.length > 0) {
    // Drinks never change, a known id is either the same drink or a removed one
    changes.push(
      db
        .prepare(
          `INSERT INTO drinks (uid, id, type_id, quantity_ml, drunk_at, rev)
           SELECT ?1, value ->> 'id', value ->> 'typeID', value ->> 'quantity',
             value ->> 'date', (SELECT rev FROM users WHERE uid = ?1)
           FROM json_each(?2) WHERE true
           ON CONFLICT (uid, id) DO NOTHING`
        )
        .bind(uid, JSON.stringify(add))
    );
  }
  if (remove.length > 0) {
    changes.push(
      db
        .prepare(
          `INSERT INTO drinks (uid, id, type_id, quantity_ml, drunk_at, removed, rev)
           SELECT ?1, value, 0, 0, 0, 1, (SELECT rev FROM users WHERE uid = ?1)
           FROM json_each(?2) WHERE true
           ON CONFLICT (uid, id) DO UPDATE
           SET type_id = 0, quantity_ml = 0, drunk_at = 0, removed = 1, rev = excluded.rev
           WHERE removed = 0`
        )
        .bind(uid, JSON.stringify(remove))
    );
  }
  if (profile) {
    changes.push(
      db
        .prepare(
          `INSERT INTO profiles (uid, gender, exercise_level, measurement_system,
             weight_kg, daily_goal_ml, updated_at, rev)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, (SELECT rev FROM users WHERE uid = ?1))
           ON CONFLICT (uid) DO UPDATE
           SET gender = excluded.gender, exercise_level = excluded.exercise_level,
             measurement_system = excluded.measurement_system,
             weight_kg = excluded.weight_kg, daily_goal_ml = excluded.daily_goal_ml,
             updated_at = excluded.updated_at, rev = excluded.rev
           WHERE excluded.updated_at > updated_at`
        )
        .bind(
          uid,
          profile.gender,
          profile.exerciseLvl,
          profile.measurementSystem,
          profile.weight,
          profile.dailyHydrationGoal,
          profile.updatedAt
        )
    );
  }

  const results = await db.batch([
    ...changes,
    db.prepare("SELECT rev FROM users WHERE uid = ?").bind(uid),
    db
      .prepare(
        `SELECT id, type_id AS typeID, quantity_ml AS quantity, drunk_at AS date
         FROM drinks WHERE uid = ? AND rev > ? AND removed = 0 AND drunk_at >= ?
         ORDER BY drunk_at`
      )
      .bind(uid, known, from),
    db
      .prepare("SELECT id FROM drinks WHERE uid = ? AND rev > ? AND removed = 1")
      .bind(uid, known),
    db
      .prepare(
        `SELECT gender, exercise_level AS exerciseLvl,
           measurement_system AS measurementSystem, weight_kg AS weight,
           daily_goal_ml AS dailyHydrationGoal, updated_at AS updatedAt
         FROM profiles WHERE uid = ? AND rev > ?`
      )
      .bind(uid, known),
  ]);
  const [user, drinks, removed, profiles] = results.slice(changes.length);

  return {
    rev: (user?.results[0] as { rev: number } | undefined)?.rev ?? 0,
    drinks: (drinks?.results ?? []) as Drink[],
    removed: ((removed?.results ?? []) as { id: string }[]).map(({ id }) => id),
    profile: (profiles?.results[0] as Profile | undefined) ?? null,
    rejected,
    reset,
  };
};

export const deleteAccount = async (db: D1Database, uid: string) => {
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM drinks WHERE uid = ?").bind(uid),
    db.prepare("DELETE FROM profiles WHERE uid = ?").bind(uid),
    db.prepare("DELETE FROM users WHERE uid = ?").bind(uid),
    db
      .prepare("DELETE FROM deleted_accounts WHERE deleted_at < ?")
      .bind(now - DELETION_LOCK),
    db
      .prepare(
        "INSERT OR REPLACE INTO deleted_accounts (uid, deleted_at) VALUES (?, ?)"
      )
      .bind(uid, now),
  ]);
};
