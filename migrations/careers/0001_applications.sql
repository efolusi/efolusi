-- The careers applications (D1 database efolusi-careers). Plan: notes, 2026-12-26-careers-application-flow-plan.
CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  sub TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role_slug TEXT NOT NULL,
  phone TEXT,
  link TEXT,
  answer TEXT NOT NULL,
  cv_object TEXT NOT NULL UNIQUE,
  cv_size INTEGER NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('received', 'withdrawn')),
  created_at TEXT NOT NULL,
  delete_after TEXT NOT NULL
);

-- One application per account and role among rows in state received.
CREATE UNIQUE INDEX applications_one_received ON applications (sub, role_slug) WHERE state = 'received';
CREATE INDEX applications_delete_after ON applications (delete_after);

-- Every CV upload, for the daily limit per account and to delete an upload that no application claimed.
CREATE TABLE uploads (
  cv_object TEXT PRIMARY KEY,
  sub TEXT NOT NULL,
  created_at TEXT NOT NULL,
  claimed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX uploads_sub_created ON uploads (sub, created_at);
CREATE INDEX uploads_unclaimed ON uploads (claimed, created_at);

-- Who on the team viewed or downloaded which application, kept 6 months.
CREATE TABLE careers_access (
  id TEXT PRIMARY KEY,
  member TEXT NOT NULL,
  application_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('view', 'download')),
  at TEXT NOT NULL
);
CREATE INDEX careers_access_at ON careers_access (at);

-- user.deleted events already handled (idempotency on eventId), kept 30 days.
CREATE TABLE webhook_events (
  event_id TEXT PRIMARY KEY,
  received_at TEXT NOT NULL
);
