-- 022_profile_photos.sql
-- Add photo_url (base64) to all three profile tables
ALTER TABLE startup_profiles  ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE investor_profiles ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE newbie_profiles   ADD COLUMN IF NOT EXISTS photo_url TEXT;
