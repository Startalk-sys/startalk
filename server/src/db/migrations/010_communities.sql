-- 010_communities.sql
-- Shared tables for all three communities

CREATE TABLE IF NOT EXISTS community_posts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  community        VARCHAR(30) NOT NULL
                   CHECK (community IN ('investor_hub','founder_space','genz')),
  title            VARCHAR(200),
  body             TEXT,
  tag              VARCHAR(50),
  -- GenZ-only structured fields
  gap_identified   TEXT,
  how_to_fix       TEXT,
  skill_they_bring TEXT,
  flagged          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  author_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  flagged    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_likes (
  post_id    UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_community_posts_feed
  ON community_posts(community, created_at DESC)
  WHERE flagged = FALSE;

CREATE INDEX IF NOT EXISTS idx_community_comments_post
  ON community_comments(post_id, created_at);
