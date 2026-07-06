-- 009_cumulative_score.sql
-- Adds public cumulative review score to both profile tables

ALTER TABLE startup_profiles
  ADD COLUMN IF NOT EXISTS cumulative_score   SMALLINT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS total_reviews      INTEGER  DEFAULT 0;

ALTER TABLE investor_profiles
  ADD COLUMN IF NOT EXISTS cumulative_score   SMALLINT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS total_reviews      INTEGER  DEFAULT 0;
