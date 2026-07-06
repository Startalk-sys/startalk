-- 007_video_sessions.sql
-- Adds video call tracking fields to session_invites

ALTER TABLE session_invites
  ADD COLUMN IF NOT EXISTS video_room_name   VARCHAR(255),
  ADD COLUMN IF NOT EXISTS video_room_url    TEXT,
  ADD COLUMN IF NOT EXISTS video_started_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS video_ended_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS investor_decision VARCHAR(20);
  -- investor_decision: 'invite' | 'pass' | 'stopped'
