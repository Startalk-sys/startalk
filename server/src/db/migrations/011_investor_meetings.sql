-- 011_investor_meetings.sql
-- Investor-to-investor meeting requests with Daily.co video

CREATE TABLE IF NOT EXISTS investor_meetings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requestee_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','accepted','declined','ended')),
  message         TEXT,
  daily_room_name VARCHAR(100),
  daily_room_url  TEXT,
  requester_token TEXT,
  requestee_token TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  responded_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_investor_meetings_requestee
  ON investor_meetings(requestee_id, status);
CREATE INDEX IF NOT EXISTS idx_investor_meetings_requester
  ON investor_meetings(requester_id, status);
