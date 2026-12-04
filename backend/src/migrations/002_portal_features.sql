-- Portal feature additions: account activation, notifications, official societies,
-- official permission documents. Additive and idempotent: only CREATE ... IF NOT EXISTS
-- and ADD COLUMN IF NOT EXISTS. No existing rows are deleted or rewritten.
-- membership_invitations / notifications match db/migrations/20261204_001_add_portal_support_tables.sql.

-- Accounts created by a General Secretary / Faculty President stay locked until the
-- invited person sets a password through their activation link. Existing users default to FALSE.
ALTER TABLE users ADD COLUMN IF NOT EXISTS pending_activation BOOLEAN NOT NULL DEFAULT FALSE;

-- Single-use invitations; only a SHA-256 digest of the token is stored.
CREATE TABLE IF NOT EXISTS membership_invitations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id      UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  email           TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'MEMBER'
                  CHECK (role IN ('MEMBER','CORE','EXECUTIVE','HEAD','GENERAL_SECRETARY','FACULTY_VICE_PRESIDENT')),
  title           TEXT,
  token_hash      BYTEA NOT NULL UNIQUE,
  expires_at      TIMESTAMPTZ NOT NULL,
  invited_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  accepted_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  membership_id   UUID REFERENCES memberships(id) ON DELETE SET NULL,
  accepted_at     TIMESTAMPTZ,
  revoked_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT membership_invitations_sha256_length CHECK (octet_length(token_hash) = 32),
  CONSTRAINT membership_invitations_one_terminal_state CHECK (accepted_at IS NULL OR revoked_at IS NULL)
);
ALTER TABLE membership_invitations ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE membership_invitations ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_membership_invitations_society_email ON membership_invitations(society_id, email);
CREATE INDEX IF NOT EXISTS idx_membership_invitations_user ON membership_invitations(user_id);

-- Durable notifications with per-user read state.
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  data       JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, created_at DESC) WHERE read_at IS NULL;

-- Official society list metadata (from the official society file).
ALTER TABLE societies ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE societies ADD COLUMN IF NOT EXISTS domain TEXT;
ALTER TABLE societies ADD COLUMN IF NOT EXISTS official_faculty_presidents JSONB;

-- Official permission document, generated after final DOSA approval.
ALTER TABLE permissions ADD COLUMN IF NOT EXISTS official_document_file_id UUID REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE permissions ADD COLUMN IF NOT EXISTS official_document_generated_at TIMESTAMPTZ;
ALTER TABLE permissions ADD COLUMN IF NOT EXISTS official_document_error TEXT;
