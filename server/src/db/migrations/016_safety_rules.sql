-- Rule 1: meetings_today cap already stored on sessions.
-- Enforce daily total: track completed meetings per investor per day via sessions table.
-- No schema change needed — enforcement is in application code.

-- Rule 3: Founder misrepresentation reports
CREATE TABLE IF NOT EXISTS founder_reports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  startup_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id      UUID REFERENCES sessions(id) ON DELETE SET NULL,
  category        VARCHAR(40) NOT NULL
                    CHECK (category IN ('phase_mismatch','funding_ask_mismatch','misleading_description','other')),
  note            TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(reporter_id, startup_user_id)   -- one report per investor per founder
);

CREATE INDEX IF NOT EXISTS idx_founder_reports_startup ON founder_reports(startup_user_id);
CREATE INDEX IF NOT EXISTS idx_founder_reports_created ON founder_reports(created_at);

-- Flag column on startup_profiles
ALTER TABLE startup_profiles
  ADD COLUMN IF NOT EXISTS flagged_for_review  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS flagged_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS flag_reason         TEXT;
