
/**
 * @file tool-registry.js
 * @description Allowlisted deterministic navigation tools
 * available to the AI orchestration layer.
 */

import { z } from 'zod'
import {
  saveConfirmedTrip
} from '../services/trip.service.js'

import {
  saveTripSchema
} from '../validators/trip.validator.js'
import {
  resolveLocation
} from '../services/navigation.service.js'

import {
  searchNearbyPlaces
} from '../services/geoapify.service.js'

import {
  computeRoute
} from '../services/routing.service.js'

import {
  resolveLocationSchema,
  nearbyPlacesSchema,
  computeRouteSchema
} from '../validators/navigation.validator.js'

import {
  placeCategorySchema
} from './trip-plan.schema.js'

import {
  ProviderError
} from '../utils/provider-client.js'

/**
 * Estimated stop durations in minutes.
 *
 * These are application assumptions, not live provider data.
 */
const DEFAULT_STOP_DURATIONS = Object.freeze({
  gas: 5,
  coffee: 10,
  pharmacy: 10,
  restaurant: 30,
  supermarket: 20,
  parking: 5
})

/**
 * Validates stop duration estimation parameters.
 */
const stopDurationSchema = z.strictObject({

  category: placeCategorySchema.nullable(),

  requestedMinutes: z.number()
    .int()
    .min(0)
    .max(180)
    .nullable()
})

/**
 * Estimates a stop duration using explicit user input
 * or documented application defaults.
 *
 * @param {object} args - Validated duration parameters.
 * @returns {object} Duration and its provenance.
 */
function estimateStopDuration(args) {

  if (args.requestedMinutes !== null) {
    return {
      durationMinutes: args.requestedMinutes,
      source: 'user_specified'
    }
  }

  return {
    durationMinutes:
      DEFAULT_STOP_DURATIONS[args.category] ?? 15,

    source: 'application_estimate'
  }
}

/**
 * Defines permitted tools, input schemas and handlers.
 */
const TOOL_REGISTRY = Object.freeze({

  estimate_stop_duration: {
    schema: stopDurationSchema,
  
    execute: args => estimateStopDuration(args)
  },
  
  save_trip: {
    schema: saveTripSchema,
  
    execute: (args, context) => {
      if (
        !context?.sessionId ||
        context.userConfirmed !== true
      ) {
        throw new ProviderError(
          'Unauthorized trip save operation',
          400
        )
      }
  
      return saveConfirmedTrip({
        ...args,
        sessionId: context.sessionId
      })
    }
  },

  geocode_place: {
    schema: resolveLocationSchema,

    execute: args => resolveLocation(
      args.query,
      args.origin ?? null,
      args.confirmedPlaceId ?? null,
      args.expectedCategory ?? null
    )
  },

  search_nearby_places: {
    schema: nearbyPlacesSchema,

    execute: args => searchNearbyPlaces(args)
  },

  compute_route: {
    schema: computeRouteSchema,

    execute: args => computeRoute(
      args.points,
      args.profile
    )
  },

  estimate_stop_duration: {
    schema: stopDurationSchema,

    execute: args => estimateStopDuration(args)
  }
})

/**
 * Returns the names of permitted navigation tools.
 *
 * @returns {string[]}
 */
export function getAvailableTools() {
  return Object.keys(TOOL_REGISTRY)
}

/**
 * Validates and executes an allowlisted navigation tool.
 *
 * @param {string} toolName - Registered tool identifier.
 * @param {object} args - Tool arguments.
 * @returns {Promise<*>} Tool execution result.
 */
export async function executeTool(
  toolName,
  args,
  context = {}
) {

  if (
    typeof toolName !== 'string' ||
    !Object.hasOwn(TOOL_REGISTRY, toolName)
  ) {
    throw new ProviderError(
      'Unauthorized tool requested',
      400
    )
  }

  const tool = TOOL_REGISTRY[toolName]

  const validated = tool.schema.safeParse(args)

  if (!validated.success) {
    throw new ProviderError(
      'Invalid tool arguments',
      400
    )
  }

  return await tool.execute(
    validated.data,
    context
  )
}