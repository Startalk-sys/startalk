-- 026_post_comment_media.sql
-- Add media_url support to community posts and comments
ALTER TABLE community_posts    ADD COLUMN IF NOT EXISTS media_url TEXT;
ALTER TABLE community_comments ADD COLUMN IF NOT EXISTS media_url TEXT;
