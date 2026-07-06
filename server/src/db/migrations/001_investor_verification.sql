-- Migration 001: Investor Verification System

-- Add admin role to the user_role enum
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'admin';

-- Add verification fields to investor_profiles
ALTER TABLE investor_profiles
  ADD COLUMN IF NOT EXISTS verification_status  VARCHAR(30)  NOT NULL DEFAULT 'pending_verification',
  ADD COLUMN IF NOT EXISTS submitted_at         TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verified_at          TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_notes          TEXT,
  ADD COLUMN IF NOT EXISTS investment_background TEXT,
  ADD COLUMN IF NOT EXISTS linkedin_url         VARCHAR(255);

-- Index for fast queue lookups
CREATE INDEX IF NOT EXISTS idx_investor_verification_status
  ON investor_profiles(verification_status);

-- Seed an admin user (change email/password hash as needed)
-- Password below is bcrypt hash of "admin1234" (12 rounds)
-- Replace with your own hash: node -e "const b=require('bcryptjs');b.hash('yourpass',12).then(console.log)"
INSERT INTO users (email, password, role)
VALUES (
  'admin@startalk.com',
  '$2a$12$placeholderHashReplaceThisBeforeUsingInProduction1234',
  'admin'
)
ON CONFLICT (email) DO NOTHING;
