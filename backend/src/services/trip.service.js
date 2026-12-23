
import { getPlan } from './plan-store.service.js'

import {
  saveTrip
} from '../repositories/trip.repository.js'

import {
  ProviderError
} from '../utils/provider-client.js'

/**
 * Saves only a server-generated, session-owned,
 * explicitly confirmed and feasible journey.
 */
export async function saveConfirmedTrip({
  sessionId,
  planId,
  idempotencyKey,
  confirmed
}) {
  if (confirmed !== true) {
    throw new ProviderError(
      'Explicit user confirmation is required',
      400
    )
  }

  const plan = getPlan(sessionId, planId)

  if (!plan) {
    throw new ProviderError(
      'Plan is unavailable or expired. Please plan your journey again.',
      400
    )
  }

  if (
    plan.journey.status !== 'success' ||
    plan.journey.evaluation?.requiresConfirmation ||
    plan.journey.evaluation?.feasible === false
  ) {
    throw new ProviderError(
      'Resolve journey constraints before saving',
      400
    )
  }

  return saveTrip({
    sessionId,
    journey: plan.journey,
    mode: plan.mode,
    idempotencyKey
  })
}