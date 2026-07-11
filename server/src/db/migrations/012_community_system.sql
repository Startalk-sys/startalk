-- 012_community_system.sql
-- Full community system: memberships, chat, groups, calls

-- 1. Add 'newbie' role  ────────────────────────────────────────────
DO $$
DECLARE v TEXT;
BEGIN
  SELECT constraint_name INTO v
  FROM information_schema.table_constraints
  WHERE table_name='users' AND constraint_type='CHECK'
    AND constraint_name LIKE '%role%'
  LIMIT 1;
  IF v IS NOT NULL THEN
    EXECUTE 'ALTER TABLE users DROP CONSTRAINT ' || quote_ident(v);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name='users' AND constraint_name='users_role_check'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('investor','startup','newbie','admin'));
  END IF;
END $$;

-- 2. Community memberships ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_memberships (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  community  VARCHAR(20) NOT NULL
             CHECK (community IN ('investor','startup','newbie')),
  is_home    BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, community)
);

-- 3. Extend community_posts ───────────────────────────────────────
-- Drop old community constraint so we can swap names
DO $$
DECLARE v TEXT;
BEGIN
  SELECT constraint_name INTO v
  FROM information_schema.table_constraints
  WHERE table_name='community_posts' AND constraint_type='CHECK'
    AND constraint_name LIKE '%community%'
  LIMIT 1;
  IF v IS NOT NULL THEN
    EXECUTE 'ALTER TABLE community_posts DROP CONSTRAINT ' || quote_ident(v);
  END IF;
END $$;

-- Clear stale test data from the old investor_hub schema
DELETE FROM community_posts;

ALTER TABLE community_posts
  ALTER COLUMN community TYPE VARCHAR(20);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name='community_posts' AND constraint_name='community_posts_community_check'
  ) THEN
    ALTER TABLE community_posts ADD CONSTRAINT community_posts_community_check
    CHECK (community IN ('investor','startup','newbie'));
  END IF;
END $$;

ALTER TABLE community_posts
  ADD COLUMN IF NOT EXISTS post_type       VARCHAR(20) NOT NULL DEFAULT 'post',
  ADD COLUMN IF NOT EXISTS source_community VARCHAR(20),
  ADD COLUMN IF NOT EXISTS looking_for_role VARCHAR(20),
  ADD COLUMN IF NOT EXISTS looking_for_desc TEXT;

-- 4. Community chat messages ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community   VARCHAR(20),
  group_id    UUID,
  sender_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_community
  ON community_chat_messages(community, created_at DESC)
  WHERE community IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_chat_group
  ON community_chat_messages(group_id, created_at)
  WHERE group_id IS NOT NULL;

-- 5. Private groups ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS private_groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL,
  description TEXT,
  created_by  UUID NOT NULL REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id  UUID NOT NULL REFERENCES private_groups(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role      VARCHAR(10) NOT NULL DEFAULT 'member'
            CHECK (role IN ('admin','member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

-- 6. Inline calls ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_calls (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id       UUID NOT NULL REFERENCES users(id),
  callee_id       UUID REFERENCES users(id),
  group_id        UUID REFERENCES private_groups(id),
  status          VARCHAR(10) NOT NULL DEFAULT 'ringing'
                  CHECK (status IN ('ringing','active','ended','missed','declined')),
  daily_room_name VARCHAR(100),
  daily_room_url  TEXT,
  caller_token    TEXT,
  callee_token    TEXT,
  started_at      TIMESTAMPTZ,
  ended_at        TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
