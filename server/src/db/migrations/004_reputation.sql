-- 004_reputation.sql
-- Adds reputation points system to both profile tables.
-- Everyone starts at 100. Reviews deduct points. Below 30 triggers 48h suspension.

ALTER TABLE startup_profiles
  ADD COLUMN IF NOT EXISTS reputation_points  INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS suspended_until    TIMESTAMPTZ;

ALTER TABLE investor_profiles
  ADD COLUMN IF NOT EXISTS reputation_points  INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS suspended_until    TIMESTAMPTZ;

-- Constraint: reputation_points must stay between 0 and 100
ALTER TABLE startup_profiles
  ADD CONSTRAINT startup_reputation_range CHECK (reputation_points BETWEEN 0 AND 100);

ALTER TABLE investor_profiles
  ADD CONSTRAINT investor_reputation_range CHECK (reputation_points BETWEEN 0 AND 100);

-- Add matched_founder_ids snapshot to sessions (JSONB array of user UUIDs)
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS matched_founder_ids JSONB;
