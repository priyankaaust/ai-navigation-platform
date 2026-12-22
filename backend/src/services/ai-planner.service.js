
/**
 * @file ai-planner.service.js
 * @description Orchestrates AI intent extraction, verified
 * location resolution, routing and constraint evaluation.
 */

import {
    generateTripIntent,
    AIProviderError
  } from '../ai/gemini.adapter.js'
  
  import {
    executeTool
  } from '../ai/tool-registry.js'
  
  import {
    evaluateConstraints
  } from '../ai/constraint-engine.js'
  
  import {
    isValidCoordinate
  } from '../utils/geo-utils.js'
  
  import {
    ProviderError
  } from '../utils/provider-client.js'
  
  /**
   * Builds a verified journey from natural-language input.
   *
   * @param {object} input - Travel request and current location.
   * @returns {Promise<object>} Planning result.
   */
  export async function planAIJourney({

    request,
    origin,
    confirmedLocations = {}
  
  } = {}, {
  
    generateIntent = generateTripIntent,
    execute = executeTool
  
  } = {}) {
  
    if (
      !origin ||
      !isValidCoordinate(
        origin.latitude,
        origin.longitude
      )
    ) {
      throw new ProviderError(
        'Invalid origin coordinates',
        400
      )
    }
  
    const toolTrace = []
  
    /**
     * Executes an approved tool and records its outcome.
     */
    async function runTool(name, args) {
  
      const startedAt = Date.now()
  
      try {
  
        const result = await execute(name, args)  
        toolTrace.push({
          tool: name,
          status: 'success',
          latencyMs: Date.now() - startedAt
        })
  
        return result
  
      } catch (error) {
  
        toolTrace.push({
          tool: name,
          status: 'failed',
          latencyMs: Date.now() - startedAt
        })
  
        throw error
      }
    }
  
    let aiResult
  
    try {
  
        aiResult = await generateIntent(request)

    } catch (error) {
  
      if (
        error instanceof AIProviderError &&
        error.statusCode >= 500
      ) {
  
        return {
          status: 'fallback_required',
          message: 'AI planning is temporarily unavailable. Please use conventional address entry.',
          fallback: {
            mode: 'manual',
            originalRequest: request
          },
          toolTrace
        }
      }
  
      throw error
    }
  
    const { plan, metadata } = aiResult
  
    if (plan.status !== 'ready') {
  
      return {
        status: plan.status,
        intent: plan,
        message: plan.clarificationQuestion,
        metadata,
        toolTrace
      }
    }
  
    // Resolve the final destination first.
  
    const destinationResult = await runTool(
      'geocode_place',
      {
        query: plan.destination,
        origin,
        confirmedPlaceId:
          confirmedLocations.destination ?? undefined
      }
    )
  
    if (destinationResult.status !== 'resolved') {
  
      return {
        status: destinationResult.status,
        intent: plan,
        locationKey: 'destination',
        query: plan.destination,
        candidates: destinationResult.candidates,
        message: 'Please confirm your destination.',
        metadata,
        toolTrace
      }
    }
  
    const destination = destinationResult.location
  
    const resolvedStops = []
  
    let searchOrigin = origin
  
    // Resolve intermediate stops in their requested order.
  
    for (let index = 0; index < plan.stops.length; index++) {
  
      const stop = plan.stops[index]
  
      let location
  
      if (stop.type === 'named') {
  
        const result = await runTool(
          'geocode_place',
          {
            query: stop.query,
            origin: searchOrigin,
            confirmedPlaceId:
              confirmedLocations[`stop_${index}`] ??
              undefined
          }
        )
  
        if (result.status !== 'resolved') {
  
          return {
            status: result.status,
            intent: plan,
            locationKey: `stop_${index}`,
            query: stop.query,
            candidates: result.candidates,
            message: `Please confirm stop ${index + 1}.`,
            metadata,
            toolTrace
          }
        }
  
        location = result.location
  
      } else {
  
        const places = await runTool(
          'search_nearby_places',
          {
            category: stop.category,
            latitude: searchOrigin.latitude,
            longitude: searchOrigin.longitude,
            radius: 3000,
            limit: 5
          }
        )
  
        if (!places.length) {
  
          return {
            status: 'clarification_required',
            intent: plan,
            locationKey: `stop_${index}`,
            candidates: [],
            message: `No verified ${stop.category} location was found within the search radius. Please specify a location or revise your request.`,
            metadata,
            toolTrace
          }
        }
  
        // Select the nearest returned candidate using
        // provider-reported proximity, not road distance.
  
        location = [...places].sort(
          (a, b) =>
            (a.distanceMeters ?? Infinity) -
            (b.distanceMeters ?? Infinity)
        )[0]
      }
  
      const duration = await runTool(
        'estimate_stop_duration',
        {
          category: stop.category,
          requestedMinutes: stop.durationMinutes
        }
      )
  
      resolvedStops.push({
        ...stop,
        location,
        durationMinutes: duration.durationMinutes,
        durationSource: duration.source
      })
  
      searchOrigin = location
    }
  
    // Build routing coordinates exclusively from
    // the user location and verified provider results.
  
    const points = [
  
      {
        name: 'Current location',
        latitude: origin.latitude,
        longitude: origin.longitude
      },
  
      ...resolvedStops.map(stop => ({
        name: stop.location.name ||
          stop.location.address,
        latitude: stop.location.latitude,
        longitude: stop.location.longitude
      })),
  
      {
        name: destination.name ||
          destination.address,
        latitude: destination.latitude,
        longitude: destination.longitude
      }
    ]
  
    const route = await runTool(
      'compute_route',
      {
        points,
        profile: plan.profile
      }
    )
  
    const evaluation = evaluateConstraints(
      route,
      resolvedStops,
      plan.constraints
    )
  
    return {
      status: evaluation.status === 'conflict'
        ? 'constraint_conflict'
        : evaluation.status === 'warning'
          ? 'constraint_warning'
          : 'success',
  
      intent: plan,
      origin: points[0],
      destination,
      stops: resolvedStops,
      route,
      evaluation,
      metadata,
      toolTrace
    }
  }