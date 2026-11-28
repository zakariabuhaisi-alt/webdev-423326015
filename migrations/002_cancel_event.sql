-- 002: add cancelled_at to events
ALTER TABLE events ADD COLUMN cancelled_at timestamptz;
