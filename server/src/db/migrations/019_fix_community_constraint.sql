-- 019_fix_community_constraint.sql
-- Drop all check constraints on community_posts and recreate with correct values

DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT constraint_name FROM information_schema.table_constraints
    WHERE table_name='community_posts' AND constraint_type='CHECK'
  LOOP
    EXECUTE 'ALTER TABLE community_posts DROP CONSTRAINT ' || quote_ident(r.constraint_name);
  END LOOP;
END $$;

ALTER TABLE community_posts
  ADD CONSTRAINT community_posts_community_check
  CHECK (community IN ('investor','startup','newbie'));
