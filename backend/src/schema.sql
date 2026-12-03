-- Society Permission Portal schema (idempotent; safe to run on every boot)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  -- STUDENT | FACULTY_PRESIDENT | ADOSA | DOSA | ADMIN
  -- (General Secretary is a per-society membership role, not a global role)
  role            TEXT NOT NULL DEFAULT 'STUDENT'
                  CHECK (role IN ('STUDENT','FACULTY_PRESIDENT','ADOSA','DOSA','ADMIN')),
  phone           TEXT,
  hostel          TEXT,
  graduation_year INT,
  gender          TEXT,
  avatar          TEXT,
  profile_complete BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS societies (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT NOT NULL UNIQUE,
  abbreviation         TEXT,
  icon_color           TEXT,
  description          TEXT,
  faculty_president_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id  UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- MEMBER | CORE | EXECUTIVE | HEAD | GENERAL_SECRETARY | FACULTY_VICE_PRESIDENT
  role        TEXT NOT NULL DEFAULT 'MEMBER'
              CHECK (role IN ('MEMBER','CORE','EXECUTIVE','HEAD','GENERAL_SECRETARY','FACULTY_VICE_PRESIDENT')),
  title       TEXT,
  joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (society_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships(user_id);

CREATE TABLE IF NOT EXISTS files (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename    TEXT NOT NULL,
  mime        TEXT NOT NULL,
  size        INT NOT NULL,
  data        BYTEA NOT NULL,
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id             UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  name                   TEXT NOT NULL,
  category               TEXT,
  tags                   TEXT[] NOT NULL DEFAULT '{}',
  target_years           INT[]  NOT NULL DEFAULT '{}',
  description            TEXT,
  venue                  TEXT,
  logo_file_id           UUID REFERENCES files(id) ON DELETE SET NULL,
  date_from              DATE NOT NULL,
  date_to                DATE NOT NULL,
  time_from              TIME,
  time_to                TIME,
  tentative_budget       NUMERIC(12,2),
  expected_participation INT,
  purpose                TEXT,
  -- mirrors the status of the event's primary EVENT permission
  status                 TEXT NOT NULL DEFAULT 'DRAFT'
                         CHECK (status IN ('DRAFT','SUBMITTED','FACULTY_APPROVED','BUDGET_APPROVED','CONFIRMED','REJECTED','REVISION_REQUIRED')),
  created_by             UUID NOT NULL REFERENCES users(id),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_events_society ON events(society_id);

CREATE TABLE IF NOT EXISTS permissions (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id             UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  event_id               UUID REFERENCES events(id) ON DELETE CASCADE,
  -- EVENT | ROOM_BOOKING | LATE | DESK | FLEX | GENERAL | ... (validated in app, so new types need no migration)
  type                   TEXT NOT NULL,
  title                  TEXT,
  venue                  TEXT,
  date_from              DATE NOT NULL,
  date_to                DATE NOT NULL,
  time_from              TIME,
  time_to                TIME,
  document_file_id       UUID REFERENCES files(id) ON DELETE SET NULL,
  document_url           TEXT,
  details                JSONB NOT NULL DEFAULT '{}'::jsonb,
  status                 TEXT NOT NULL DEFAULT 'DRAFT'
                         CHECK (status IN ('DRAFT','SUBMITTED','FACULTY_APPROVED','BUDGET_APPROVED','CONFIRMED','REJECTED','REVISION_REQUIRED')),
  created_by             UUID NOT NULL REFERENCES users(id),
  last_modified_by       UUID NOT NULL REFERENCES users(id),
  replaces_permission_id UUID REFERENCES permissions(id) ON DELETE SET NULL,
  submitted_at           TIMESTAMPTZ,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_permissions_society ON permissions(society_id);
CREATE INDEX IF NOT EXISTS idx_permissions_status ON permissions(status);
CREATE INDEX IF NOT EXISTS idx_permissions_event ON permissions(event_id);

CREATE TABLE IF NOT EXISTS approval_steps (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  from_status   TEXT NOT NULL,
  to_status     TEXT NOT NULL,
  decided_by    UUID NOT NULL REFERENCES users(id),
  comment       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_steps_permission ON approval_steps(permission_id, created_at);

CREATE TABLE IF NOT EXISTS objections (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  raised_by     UUID NOT NULL REFERENCES users(id),
  comment       TEXT NOT NULL,
  raised_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  ceded_at      TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS rooms (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  building   TEXT,
  capacity   INT,
  type       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (building, name)
);

CREATE TABLE IF NOT EXISTS room_bookings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id       UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL UNIQUE REFERENCES permissions(id) ON DELETE CASCADE,
  date_from     DATE NOT NULL,
  date_to       DATE NOT NULL,
  time_from     TIME,
  time_to       TIME,
  status        TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','CONFIRMED','CANCELLED')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bookings_room ON room_bookings(room_id);
