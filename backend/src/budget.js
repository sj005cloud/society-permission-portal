import { query } from './db.js'

export const DEFAULT_SANCTIONED_BUDGET = 50000

/** Make sure the society has its own budget record (idempotent, safe under concurrency). */
export async function ensureBudget(client, societyId) {
  await client.query(
    `INSERT INTO society_budgets (society_id, sanctioned_amount) VALUES ($1, $2) ON CONFLICT (society_id) DO NOTHING`,
    [societyId, DEFAULT_SANCTIONED_BUDGET],
  )
}

/**
 * Called inside the transition transaction, after the permission row is locked (FOR UPDATE) and its status has
 * become CONFIRMED. Records the event budget as utilised exactly once per permission.
 *  - only EVENT permissions linked to an event count; no budget stored => nothing is invented
 *  - the society's budget row is locked so concurrent approvals of the same society are serialised
 *  - UNIQUE (permission_id) + ON CONFLICT DO NOTHING means repeats can never double count
 * Returns { recorded, amount?, exceeds? }.
 */
export async function recordUtilisationOnFinalApproval(client, perm, stepId) {
  if (perm.type !== 'EVENT' || !perm.event_id) return { recorded: false }
  const ev = (await client.query('SELECT tentative_budget FROM events WHERE id=$1', [perm.event_id])).rows[0]
  const amount = ev?.tentative_budget == null ? 0 : Number(ev.tentative_budget)
  if (!(amount > 0)) return { recorded: false }

  await ensureBudget(client, perm.society_id)
  const budget = (await client.query('SELECT sanctioned_amount FROM society_budgets WHERE society_id=$1 FOR UPDATE', [perm.society_id])).rows[0]
  const used = (await client.query('SELECT COALESCE(SUM(amount),0) AS n FROM budget_utilisations WHERE society_id=$1', [perm.society_id])).rows[0].n
  const exceeds = Number(used) + amount > Number(budget.sanctioned_amount)
  const { rowCount } = await client.query(
    `INSERT INTO budget_utilisations (society_id, permission_id, event_id, amount, approval_step_id, exceeds_sanctioned)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (permission_id) DO NOTHING`,
    [perm.society_id, perm.id, perm.event_id, amount, stepId || null, exceeds],
  )
  return { recorded: rowCount > 0, amount, exceeds: rowCount > 0 && exceeds }
}

/** The three figures for the dashboard, computed from the ledger. Remaining never goes negative; overage is reported. */
export async function budgetSummary(societyId, client = { query }) {
  await ensureBudget(client, societyId)
  const b = (await client.query('SELECT sanctioned_amount FROM society_budgets WHERE society_id=$1', [societyId])).rows[0]
  const u = (await client.query('SELECT COALESCE(SUM(amount),0) AS used, count(*)::int AS n FROM budget_utilisations WHERE society_id=$1', [societyId])).rows[0]
  const sanctioned = Number(b.sanctioned_amount)
  const utilised = Number(u.used)
  const overBudgetBy = Math.max(0, utilised - sanctioned)
  // Approved events that carry no budget are listed (not given an amount) so nobody mistakes them for zero-cost.
  const missing = (await client.query(
    `SELECT count(*)::int AS n FROM permissions p LEFT JOIN events e ON e.id = p.event_id
     WHERE p.society_id=$1 AND p.type='EVENT' AND p.status='CONFIRMED' AND (e.tentative_budget IS NULL OR e.tentative_budget <= 0)`,
    [societyId])).rows[0].n
  const warnings = []
  if (overBudgetBy > 0) warnings.push({ code: 'OVER_BUDGET', message: `Approved events exceed the sanctioned budget by ₹${overBudgetBy.toLocaleString('en-IN')}.` })
  if (missing > 0) warnings.push({ code: 'APPROVED_WITHOUT_BUDGET', message: `${missing} approved event${missing > 1 ? 's have' : ' has'} no budget recorded and ${missing > 1 ? 'are' : 'is'} not counted.` })
  return {
    societyId,
    currency: 'INR',
    sanctioned,
    utilised,
    remaining: Math.max(0, sanctioned - utilised),
    overBudgetBy,
    approvedEventsCounted: u.n,
    approvedWithoutBudget: missing,
    warnings,
  }
}

/**
 * Give every society its own budget record and record any already-finally-approved event budgets that have no ledger row yet.
 * Idempotent (ON CONFLICT DO NOTHING); runs after the official society sync so societies added there are covered too.
 * Confirmed events can no longer be edited, so the stored budget is the one that was approved.
 */
export async function initialiseBudgets(client = { query }) {
  await client.query(`INSERT INTO society_budgets (society_id, sanctioned_amount) SELECT id, ${DEFAULT_SANCTIONED_BUDGET} FROM societies ON CONFLICT (society_id) DO NOTHING`)
  await client.query(
    `INSERT INTO budget_utilisations (society_id, permission_id, event_id, amount, approval_step_id, recorded_at)
     SELECT p.society_id, p.id, p.event_id, e.tentative_budget,
            (SELECT a.id FROM approval_steps a WHERE a.permission_id = p.id AND a.to_status = 'CONFIRMED' ORDER BY a.created_at DESC LIMIT 1),
            COALESCE((SELECT a.created_at FROM approval_steps a WHERE a.permission_id = p.id AND a.to_status = 'CONFIRMED' ORDER BY a.created_at DESC LIMIT 1), p.updated_at)
     FROM permissions p JOIN events e ON e.id = p.event_id
     WHERE p.type = 'EVENT' AND p.status = 'CONFIRMED' AND e.tentative_budget IS NOT NULL AND e.tentative_budget > 0
     ORDER BY p.updated_at, p.id
     ON CONFLICT (permission_id) DO NOTHING`)
}
