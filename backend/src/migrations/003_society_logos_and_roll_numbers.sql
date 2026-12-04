-- Additive and idempotent (ADD COLUMN IF NOT EXISTS / CREATE INDEX IF NOT EXISTS only).
-- No existing row is deleted or rewritten; both new columns start out NULL.

-- Society logo (filled from the official society list on boot; never overwrites a value already stored).
ALTER TABLE societies ADD COLUMN IF NOT EXISTS logo_url TEXT;

-- Student roll number, edited on the student's own profile. Only STUDENT accounts ever get a value.
ALTER TABLE users ADD COLUMN IF NOT EXISTS roll_number TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_roll_number ON users (lower(roll_number)) WHERE roll_number IS NOT NULL;
