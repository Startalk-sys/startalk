-- StarTalk Database Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE user_role AS ENUM ('startup', 'investor');
CREATE TYPE match_status AS ENUM ('pending', 'accepted', 'rejected');

CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email       VARCHAR(255) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  role        user_role NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE startup_profiles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  tagline         VARCHAR(255),
  description     TEXT,
  industry        VARCHAR(100),
  stage           VARCHAR(100),
  funding_goal    NUMERIC(15, 2),
  website         VARCHAR(255),
  logo_url        VARCHAR(255),
  pitch_deck_url  VARCHAR(255),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE investor_profiles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name              VARCHAR(255) NOT NULL,
  bio               TEXT,
  firm              VARCHAR(255),
  focus_industries  TEXT[],
  investment_stages TEXT[],
  min_investment    NUMERIC(15, 2),
  max_investment    NUMERIC(15, 2),
  portfolio_size    INTEGER DEFAULT 0,
  avatar_url        VARCHAR(255),
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE matches (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  startup_id  UUID REFERENCES startup_profiles(id) ON DELETE CASCADE,
  investor_id UUID REFERENCES investor_profiles(id) ON DELETE CASCADE,
  status      match_status DEFAULT 'pending',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (startup_id, investor_id)
);

CREATE TABLE messages (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id    UUID REFERENCES matches(id) ON DELETE CASCADE,
  sender_id   UUID REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  read        BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_matches_startup ON matches(startup_id);
CREATE INDEX idx_matches_investor ON matches(investor_id);
CREATE INDEX idx_messages_match ON messages(match_id);
CREATE INDEX idx_messages_sender ON messages(sender_id);
