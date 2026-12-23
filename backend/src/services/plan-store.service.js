
import { randomUUID } from 'node:crypto'

const plans = new Map()

const PLAN_TTL_MS = 30 * 60 * 1000
const MAX_PLANS = 200

function removeExpiredPlans() {
  const now = Date.now()

  for (const [id, plan] of plans) {
    if (plan.expiresAt <= now) {
      plans.delete(id)
    }
  }
}

/**
 * Stores a server-generated journey temporarily.
 */
export function storePlan(sessionId, journey, mode) {
  removeExpiredPlans()

  while (plans.size >= MAX_PLANS) {
    const oldestId = plans.keys().next().value
    plans.delete(oldestId)
  }

  const planId = randomUUID()

  plans.set(planId, {
    sessionId,
    journey: structuredClone(journey),
    mode,
    expiresAt: Date.now() + PLAN_TTL_MS
  })

  return planId
}

/**
 * Retrieves a plan only for its owning session.
 */
export function getPlan(sessionId, planId) {
  removeExpiredPlans()

  const plan = plans.get(planId)

  if (!plan || plan.sessionId !== sessionId) {
    return null
  }

  return structuredClone(plan)
}

/**
 * Attaches a plan identifier to a calculated journey.
 */
export function attachPlanId(sessionId, result, mode) {
  const supportedStatuses = [
    'success',
    'constraint_conflict',
    'constraint_warning'
  ]

  if (
    !supportedStatuses.includes(result.status) ||
    !result.route ||
    !result.destination
  ) {
    return result
  }

  return {
    ...result,
    planId: storePlan(sessionId, result, mode)
  }
}