-- For the numbers of the admin page. Both are empty for the accounts that
-- existed before, `last_seen_day` until they open the app again.
ALTER TABLE users ADD COLUMN created_at INTEGER;
-- Only the day in Vienna ("2026-12-28"), not the time
ALTER TABLE users ADD COLUMN last_seen_day TEXT;
