-- 019_fix_community_constraint.sql
-- Fix community_posts CHECK constraint to use correct community values

ALTER TABLE community_posts DROP CONSTRAINT IF EXISTS community_posts_community_check;
ALTER TABLE community_posts DROP CONSTRAINT IF EXISTS community_posts_community_community_check;

ALTER TABLE community_posts
  ADD CONSTRAINT community_posts_community_check
  CHECK (community IN ('investor','startup','newbie'));
