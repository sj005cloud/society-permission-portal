-- Additive support tables for persistent sessions, membership activation, audit history, and notifications.
-- Requires the existing Express schema tables users, societies, and memberships.

-- Server-side session state keyed by an opaque session identifier.
CREATE TABLE IF NOT EXISTS http_sessions (
  session_id   TEXT PRIMARY KEY,
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  session_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT http_sessions_session_id_not_empty CHECK (length(session_id) > 0)
);

CREATE INDEX IF NOT EXISTS idx_http_sessions_user
  ON http_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_http_sessions_expires_at
  ON http_sessions(expires_at);

-- Single-use society membership invitations store only a SHA-256 token digest.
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

CREATE INDEX IF NOT EXISTS idx_membership_invitations_society_email
  ON membership_invitations(society_id, email);
CREATE INDEX IF NOT EXISTS idx_membership_invitations_pending_expiry
  ON membership_invitations(expires_at)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

-- Durable user-facing notifications with per-user read state.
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

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id, created_at DESC)
  WHERE read_at IS NULL;

-- Activity history with an optional actor and polymorphic target.
CREATE TABLE IF NOT EXISTS activity_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action        TEXT NOT NULL,
  entity_type   TEXT,
  entity_id     UUID,
  details       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);


