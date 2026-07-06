-- Migration 003: Investor Sessions

CREATE TABLE IF NOT EXISTS sessions (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  investor_id         UUID NOT NULL REFERENCES investor_profiles(id) ON DELETE CASCADE,
  meetings_today      INTEGER NOT NULL CHECK (meetings_today BETWEEN 1 AND 30),
  filter_niche        VARCHAR(255),
  filter_stages       TEXT[],
  filter_min_budget   NUMERIC(15, 2),
  filter_max_budget   NUMERIC(15, 2),
  status              VARCHAR(20) DEFAULT 'active',  -- active | completed | cancelled
  meetings_completed  INTEGER DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_investor ON sessions(investor_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status   ON sessions(status);
