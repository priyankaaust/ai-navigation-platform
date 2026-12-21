/**
 * @file navigation.service.js
 * @description Navigation orchestration service for NavPilot AI.
 *
 * Coordinates verified location resolution, ambiguity
 * handling, input validation and multi-stop route computation.
 *
 * Acts as an orchestration layer between REST API
 * controllers, the future AI planner and mapping adapters.
 *
 * External providers:
 * - Geoapify: Geocoding and place resolution.
 * - OpenRouteService: Route computation.
 *
 * Design principles:
 * - Separation of concerns
 * - Deterministic validation
 * - No fabricated location data
 * - Clarification instead of guessing
 */


import { geocodePlace } from './geoapify.service.js'
import { computeRoute } from './routing.service.js'
import { ProviderError } from '../utils/provider-client.js'
import {
  isValidCoordinate,
  normalizeText
} from '../utils/geo-utils.js'


/**
 * Resolves a named location using geographic context,
 * entity classification and provider confidence.
 *
 * Supports optional category constraints and
 * user-confirmed provider place IDs.
 *
 * Requests clarification when a unique qualifying
 * location cannot be established.
 *
 * @param {string} query - Location name or address.
 * @param {Object|null} [origin=null] - Geographic context.
 * @param {string|null} [confirmedPlaceId=null] -
 * User-confirmed provider place ID.
 * @param {string|null} [expectedCategory=null] -
 * Explicitly requested entity category.
 *
 * @returns {Promise<Object>} Location resolution result.
 *
 * @throws {ProviderError} If validation or provider
 * communication fails.
 */
export async function resolveLocation(
    query,
    origin = null,
    confirmedPlaceId = null,
    expectedCategory = null
  ) {
    if (
      expectedCategory !== null &&
      (
        typeof expectedCategory !== 'string' ||
        !expectedCategory.trim() ||
        expectedCategory.length > 100
      )
    ) {
      throw new ProviderError(
        'Invalid expected category',
        400
      )
    }
  
    const candidates = await geocodePlace(
      query,
      5,
      origin
    )
  
    // Apply an explicit category constraint
    const eligibleCandidates = expectedCategory
      ? candidates.filter(candidate =>
          matchesCategory(candidate, expectedCategory)
        )
      : candidates
  
    // Validate a user-confirmed candidate
    if (confirmedPlaceId !== null) {
      const confirmedLocation = eligibleCandidates.find(
        candidate =>
          candidate.placeId === confirmedPlaceId
      )
  
      if (!confirmedLocation) {
        throw new ProviderError(
          'Confirmed location is no longer available',
          400
        )
      }
  
      return {
        status: 'resolved',
        location: confirmedLocation
      }
    }
  
    // Handle missing or unsuitable candidates
    if (eligibleCandidates.length === 0) {
      return {
        status: 'not_found',
        query,
        candidates: []
      }
    }
  
    // Identify high-confidence exact-name matches
    const exactMatches = eligibleCandidates.filter(
      candidate =>
        normalizeText(candidate.name) ===
          normalizeText(query) &&
        candidate.confidence >= 0.9
    )
  
    if (exactMatches.length === 1) {
      return {
        status: 'resolved',
        location: exactMatches[0]
      }
    }
  
    // Preserve ambiguity instead of guessing
    return {
      status: 'clarification_required',
      query,
      candidates: eligibleCandidates
    }
}
/**
 * Determines whether a location candidate belongs
 * to the requested category or one of its subcategories.
 *
 * Supports hierarchical Geoapify category values.
 *
 * @param {Object} candidate - Normalized location.
 * @param {string} expectedCategory - Requested category.
 *
 * @returns {boolean} True when the category matches.
 */
function matchesCategory(candidate, expectedCategory) {
    const categories = candidate.categories ?? []
  
    return categories.some(category =>
      category === expectedCategory ||
      category.startsWith(`${expectedCategory}.`)
    )
  }
/**
 * Orchestrates the complete journey-planning workflow
 * by coordinating geocoding and routing services.
 *
 * Validates the origin, destination, waypoints and
 * routing profile before resolving requested locations.
 *
 * Preserves the requested waypoint order and calculates
 * a route only after all locations are resolved.
 *
 * Returns a clarification response when a location
 * cannot be uniquely identified.
 *
 * @param {Object} options - Journey planning parameters.
 * @param {Object} options.origin - Starting location.
 * @param {number} options.origin.latitude - Origin latitude.
 * @param {number} options.origin.longitude - Origin longitude.
 * @param {string} options.destination - Destination name.
 * @param {string[]} [options.waypoints=[]] - Intermediate stops.
 * @param {string} [options.profile='driving-car'] - Travel mode.
 * @param {Object} [options.confirmedLocations={}] -
 * Confirmed provider place IDs indexed by location order.
 * @param {Object} [options.expectedCategories={}] -
 * Expected entity categories indexed by location order.
 *
 * @returns {Promise<Object>} Journey result containing
 * resolved locations, route geometry, distance, duration
 * and individual route segments, or a clarification
 * or not-found response.
 *
 * @throws {ProviderError} If validation or provider
 * communication fails.
 */
export async function planJourney({
    origin,
    destination,
    waypoints = [],
    profile = 'driving-car',
    confirmedLocations = {},
    expectedCategories = {}
  } = {}) {

  if (
    !origin ||
    !isValidCoordinate(origin.latitude, origin.longitude)
  ) {
    throw new ProviderError('Invalid origin coordinates', 400)
  }

  const validQuery = value =>
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= 300

  if (!validQuery(destination)) {
    throw new ProviderError('Invalid destination', 400)
  }

  if (
    !Array.isArray(waypoints) ||
    waypoints.length > 8 ||
    !waypoints.every(validQuery)
  ) {
    throw new ProviderError('Invalid waypoints', 400)
  }

  if (
    !['driving-car', 'cycling-regular', 'foot-walking']
      .includes(profile)
  ) {
    throw new ProviderError('Unsupported routing profile', 400)
  }

  const queries = [...waypoints, destination]

/**
 * Validates an index-based location constraint map.
 *
 * @param {Object} values - Location constraints.
 * @param {number} maxLength - Maximum value length.
 * @returns {boolean} Whether all entries are valid.
 */
const validLocationMap = (values, maxLength) =>
    values !== null &&
    typeof values === 'object' &&
    !Array.isArray(values) &&
    Object.entries(values).every(([key, value]) =>
      /^(0|[1-9]\d*)$/.test(key) &&
      Number(key) < queries.length &&
      typeof value === 'string' &&
      value.trim().length > 0 &&
      value.length <= maxLength
    )
  
  if (!validLocationMap(confirmedLocations, 512)) {
    throw new ProviderError(
      'Invalid confirmed locations',
      400
    )
  }
  
  if (!validLocationMap(expectedCategories, 100)) {
    throw new ProviderError(
      'Invalid expected categories',
      400
    )
  }
  const resolvedLocations = []

  for (let index = 0; index < queries.length; index++) {
    const query = queries[index]
    const result = await resolveLocation(
        query,
        origin,
        confirmedLocations[index] ?? null,
        expectedCategories[index] ?? null
      )
    if (result.status !== 'resolved') {
      return {
        status: result.status,
        query,
        locationIndex: index,
        locationType:
          index === queries.length - 1
            ? 'destination'
            : 'waypoint',
        candidates: result.candidates,
        message:
          result.status === 'not_found'
            ? `No verified location found for "${query}".`
            : `Please confirm which location you mean by "${query}".`
      }
    }

    resolvedLocations.push(result.location)
  }

  const points = [
    {
      name: 'Current location',
      latitude: origin.latitude,
      longitude: origin.longitude
    },
    ...resolvedLocations
  ]

  const route = await computeRoute(points, profile)

  return {
    status: 'success',
    origin: points[0],
    destination: resolvedLocations.at(-1),
    waypoints: resolvedLocations.slice(0, -1),
    route
  }
}