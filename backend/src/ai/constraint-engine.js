
/**
 * @file constraint-engine.js
 * @description Deterministic evaluation of trip constraints.
 */

/**
 * Evaluates total journey duration against user constraints.
 *
 * @param {object} route - Verified routing provider result.
 * @param {Array} stops - Resolved stops with duration estimates.
 * @param {object} constraints - Validated user constraints.
 * @returns {object} Constraint evaluation result.
 */
export function evaluateConstraints(
    route,
    stops,
    constraints
  ) {
  
    if (
      !Number.isFinite(route?.durationMinutes) ||
      route.durationMinutes < 0
    ) {
      throw new Error('Invalid route duration')
    }
  
    if (
      !Array.isArray(stops) ||
      stops.some(stop =>
        !Number.isFinite(stop.durationMinutes) ||
        stop.durationMinutes < 0
      )
    ) {
      throw new Error('Invalid stop durations')
    }
  
    const travelMinutes = route.durationMinutes
  
    const stopMinutes = stops.reduce(
      (total, stop) => total + stop.durationMinutes,
      0
    )
  
    const totalMinutes = travelMinutes + stopMinutes
  
    const maxTotalMinutes = constraints.maxTotalMinutes
  
    const exceedsLimit =
      maxTotalMinutes !== null &&
      totalMinutes > maxTotalMinutes
  
    const overrunMinutes = exceedsLimit
      ? totalMinutes - maxTotalMinutes
      : 0
  
    const hardConflict =
      exceedsLimit &&
      constraints.deadlineType === 'hard'
  
    const softConflict =
      exceedsLimit &&
      constraints.deadlineType === 'soft'
  
    const optionalStops = stops
      .map((stop, index) => ({ ...stop, index }))
      .filter(stop => !stop.required)
  
    const suggestions = []
  
    if (exceedsLimit) {
  
      for (const stop of optionalStops) {
  
        suggestions.push({
          action: 'remove_optional_stop',
          stopIndex: stop.index,
          stopName: stop.location.name ||
            stop.location.address,
          estimatedStopMinutesSaved:
            stop.durationMinutes,
          requiresConfirmation: true,
          requiresRouteRecalculation: true
        })
      }
  
      suggestions.push({
        action: 'extend_time_limit',
        suggestedLimitMinutes: Math.ceil(totalMinutes),
        requiresConfirmation: true
      })
    }
  
    return {
      status: hardConflict
        ? 'conflict'
        : softConflict
          ? 'warning'
          : 'satisfied',
  
      feasible: !hardConflict,
  
      travelMinutes,
      stopMinutes,
      totalMinutes,
  
      maxTotalMinutes,
      deadlineType: constraints.deadlineType,
  
      overrunMinutes,
  
      requiresConfirmation: exceedsLimit,
  
      suggestions,
  
      message: hardConflict
        ? 'The estimated journey exceeds your required time limit.'
        : softConflict
          ? 'The estimated journey exceeds your preferred time limit.'
          : 'The estimated journey satisfies the supported time constraints.',
  
      assumptions: [
        'Route duration is estimated by the routing provider.',
        'Stop durations are user-specified or application estimates.',
        'Arrival times are not guaranteed.'
      ]
    }
  }