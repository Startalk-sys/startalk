-- 008_reviews.sql
-- Post-session review system

CREATE TABLE IF NOT EXISTS session_reviews (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Which pitch this review is for
  session_id       UUID NOT NULL REFERENCES sessions(id)  ON DELETE CASCADE,
  invite_id        UUID NOT NULL REFERENCES session_invites(id) ON DELETE CASCADE,

  -- Who wrote the review and who it's about
  reviewer_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewee_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewer_role    VARCHAR(10) NOT NULL CHECK (reviewer_role IN ('investor','startup')),

  -- ── Investor rating a founder ──────────────────────────────────
  pitch_clarity    SMALLINT CHECK (pitch_clarity    BETWEEN 1 AND 5),
  honesty          SMALLINT CHECK (honesty          BETWEEN 1 AND 5),
  preparation      SMALLINT CHECK (preparation      BETWEEN 1 AND 5),
  overall_founder  SMALLINT CHECK (overall_founder  BETWEEN 1 AND 5),

  -- ── Founder rating an investor ─────────────────────────────────
  punctuality      SMALLINT CHECK (punctuality      BETWEEN 1 AND 5),
  respectfulness   SMALLINT CHECK (respectfulness   BETWEEN 1 AND 5),
  clarity_decision SMALLINT CHECK (clarity_decision BETWEEN 1 AND 5),
  overall_investor SMALLINT CHECK (overall_investor BETWEEN 1 AND 5),

  -- Optional free-text (Phase 6 filter will run on this)
  comment          TEXT,
  comment_flagged  BOOLEAN DEFAULT FALSE,  -- set by Phase 6 filter

  created_at       TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE (invite_id, reviewer_id)  -- one review per person per pitch
);

-- Tracks which pitches still need reviews (used for lock enforcement)
-- Populated by the server after each completed pitch, cleared after both reviews submitted
CREATE TABLE IF NOT EXISTS pending_reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id)  ON DELETE CASCADE,
  invite_id   UUID NOT NULL REFERENCES session_invites(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (invite_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_session_reviews_reviewee ON session_reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_session_reviews_invite   ON session_reviews(invite_id);
CREATE INDEX IF NOT EXISTS idx_pending_reviews_user     ON pending_reviews(user_id);
