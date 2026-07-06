-- 006_session_invites.sql
-- Tracks per-founder invites within a session.
-- Supports the 5-minute accept window and auto-backfill logic.

CREATE TABLE IF NOT EXISTS session_invites (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id        UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  founder_user_id   UUID NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  match_score       NUMERIC(5,1) NOT NULL,
  rank              INTEGER NOT NULL,        -- 1 = highest match score
  status            VARCHAR(20) NOT NULL DEFAULT 'pending',
                                             -- pending | accepted | declined | expired | completed
  invited_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at        TIMESTAMPTZ NOT NULL,    -- invited_at + 5 minutes
  responded_at      TIMESTAMPTZ,
  queue_position    INTEGER,                 -- set when founder accepts (1 = next to pitch)
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_session_invite_unique
  ON session_invites(session_id, founder_user_id);

CREATE INDEX IF NOT EXISTS idx_session_invites_session ON session_invites(session_id);
CREATE INDEX IF NOT EXISTS idx_session_invites_founder ON session_invites(founder_user_id);
CREATE INDEX IF NOT EXISTS idx_session_invites_pending
  ON session_invites(session_id) WHERE status = 'pending';

-- Store the full ranked list on the session for backfill
-- Format: [{ user_id, score, rank }, ...]  ordered best → worst
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS ranked_founder_ids JSONB,
  ADD COLUMN IF NOT EXISTS invite_cursor      INTEGER DEFAULT 0;
  -- invite_cursor: how many founders from ranked list have been invited so far
