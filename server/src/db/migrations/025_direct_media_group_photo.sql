-- media in direct messages
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS media_url TEXT;

-- group profile photo + allow name updates
ALTER TABLE private_groups ADD COLUMN IF NOT EXISTS photo_url TEXT;
