-- 020_community_tables.sql
-- Safely create community tables that 012 may not have committed

CREATE TABLE IF NOT EXISTS community_memberships (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  community  VARCHAR(20) NOT NULL
             CHECK (community IN ('investor','startup','newbie')),
  is_home    BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, community)
);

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

ALTER TABLE community_posts
  ADD COLUMN IF NOT EXISTS post_type       VARCHAR(20) NOT NULL DEFAULT 'post',
  ADD COLUMN IF NOT EXISTS source_community VARCHAR(20),
  ADD COLUMN IF NOT EXISTS looking_for_role VARCHAR(20),
  ADD COLUMN IF NOT EXISTS looking_for_desc TEXT;
