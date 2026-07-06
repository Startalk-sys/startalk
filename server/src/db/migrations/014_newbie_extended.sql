-- Extend newbie_profiles with additional fields
ALTER TABLE newbie_profiles
  ADD COLUMN IF NOT EXISTS interested_fields TEXT,
  ADD COLUMN IF NOT EXISTS aspiration VARCHAR(10) CHECK (aspiration IN ('investor', 'startup')),
  ADD COLUMN IF NOT EXISTS education TEXT,
  ADD COLUMN IF NOT EXISTS past_experience TEXT,
  ADD COLUMN IF NOT EXISTS previous_projects TEXT;

-- Connection requests from newbies to investors/founders
CREATE TABLE IF NOT EXISTS newbie_connection_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  newbie_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message      TEXT NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','accepted','declined')),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(newbie_id, target_id)
);
