-- Society budgets. Additive and idempotent (CREATE ... IF NOT EXISTS / ON CONFLICT DO NOTHING only).
-- No existing row is deleted or rewritten, and the permission / approval_steps records are never touched.

-- One budget record per society. The sanctioned amount is per society and defaults to Rs. 50,000.
CREATE TABLE IF NOT EXISTS society_budgets (
  society_id        UUID PRIMARY KEY REFERENCES societies(id) ON DELETE CASCADE,
  sanctioned_amount NUMERIC(12,2) NOT NULL DEFAULT 50000 CHECK (sanctioned_amount >= 0),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ledger of budget that has been utilised. A row is written exactly once per permission, at the moment DOSA
-- gives final approval (status CONFIRMED). UNIQUE (permission_id) is what makes double counting impossible.
-- `amount` is a snapshot of the event budget at that moment, so later edits cannot change what was utilised.
CREATE TABLE IF NOT EXISTS budget_utilisations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  society_id       UUID NOT NULL REFERENCES societies(id) ON DELETE CASCADE,
  permission_id    UUID NOT NULL UNIQUE REFERENCES permissions(id) ON DELETE CASCADE,
  event_id         UUID REFERENCES events(id) ON DELETE SET NULL,
  amount           NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  approval_step_id UUID REFERENCES approval_steps(id) ON DELETE SET NULL,
  -- TRUE when this approval took the society's utilised total above its sanctioned budget
  exceeds_sanctioned BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_budget_utilisations_society ON budget_utilisations(society_id);

-- Initialise a budget for every existing society (safe to re-run).
INSERT INTO society_budgets (society_id) SELECT id FROM societies ON CONFLICT (society_id) DO NOTHING;

-- Permissions that already received final DOSA approval before this feature existed: record the budget the
-- event actually stored, linked to the real CONFIRMED approval step. Events without a budget are skipped.
INSERT INTO budget_utilisations (society_id, permission_id, event_id, amount, approval_step_id, recorded_at)
SELECT p.society_id, p.id, p.event_id, e.tentative_budget,
       (SELECT a.id FROM approval_steps a WHERE a.permission_id = p.id AND a.to_status = 'CONFIRMED' ORDER BY a.created_at DESC LIMIT 1),
       COALESCE((SELECT a.created_at FROM approval_steps a WHERE a.permission_id = p.id AND a.to_status = 'CONFIRMED' ORDER BY a.created_at DESC LIMIT 1), p.updated_at)
FROM permissions p JOIN events e ON e.id = p.event_id
WHERE p.type = 'EVENT' AND p.status = 'CONFIRMED' AND e.tentative_budget IS NOT NULL AND e.tentative_budget > 0
ON CONFLICT (permission_id) DO NOTHING;
