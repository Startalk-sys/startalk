-- 021_chat_media.sql
-- Add media support to community chat messages
ALTER TABLE community_chat_messages ADD COLUMN IF NOT EXISTS media_url TEXT;
