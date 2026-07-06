-- Add missing role values to the user_role enum.
-- ALTER TYPE ... ADD VALUE is not transactional in PostgreSQL,
-- so IF NOT EXISTS guards against re-running.
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'newbie';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'admin';
