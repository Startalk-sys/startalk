-- Cross-posted copies point back to the original post so comments are shared
ALTER TABLE community_posts
  ADD COLUMN IF NOT EXISTS canonical_post_id BIGINT REFERENCES community_posts(id) ON DELETE CASCADE;
