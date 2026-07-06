-- Migration 002: Full Onboarding Fields (Phase 2.5)

-- ── Founder / Startup profile ──────────────────────────────────

-- Drop old free-text stage column, replace with enforced enum values
-- We keep it as VARCHAR but enforce values server-side
ALTER TABLE startup_profiles
  ADD COLUMN IF NOT EXISTS one_line_description  VARCHAR(160),
  ADD COLUMN IF NOT EXISTS current_phase         VARCHAR(30),   -- Idea|Building|Ready to Launch|Scaling
  ADD COLUMN IF NOT EXISTS pitch_summary         TEXT,          -- written pitch preview
  ADD COLUMN IF NOT EXISTS pitch_video_url       VARCHAR(500),  -- optional URL (YouTube/Loom/Drive)
  ADD COLUMN IF NOT EXISTS completeness_score    INTEGER DEFAULT 0;

-- Rename existing 'tagline' usage — keep tagline, one_line_description is the spec field
-- (tagline stays for backward compat; one_line_description is the canonical field)

-- ── Investor profile ───────────────────────────────────────────
ALTER TABLE investor_profiles
  ADD COLUMN IF NOT EXISTS preferred_stages      TEXT[],        -- preferred startup phases
  ADD COLUMN IF NOT EXISTS meetings_per_day      INTEGER DEFAULT 3 CHECK (meetings_per_day BETWEEN 1 AND 50);

-- Index for matching algorithm (Phase 3)
CREATE INDEX IF NOT EXISTS idx_startup_phase    ON startup_profiles(current_phase);
CREATE INDEX IF NOT EXISTS idx_startup_score    ON startup_profiles(completeness_score DESC);
CREATE INDEX IF NOT EXISTS idx_investor_meetings ON investor_profiles(meetings_per_day);
