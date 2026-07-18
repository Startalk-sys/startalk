ALTER TABLE direct_messages          ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES direct_messages(id) ON DELETE SET NULL;
ALTER TABLE community_chat_messages  ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES community_chat_messages(id) ON DELETE SET NULL;
ALTER TABLE community_comments       ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES community_comments(id) ON DELETE SET NULL;
