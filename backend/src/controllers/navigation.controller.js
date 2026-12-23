
/**
 * @file navigation.controller.js
 * @description HTTP controllers for location resolution,
 * nearby-place search, journey planning, and route computation.
 */
import {
  attachPlanId
} from '../services/plan-store.service.js'
import {
    resolveLocation,
    planJourney
  } from '../services/navigation.service.js'
  
  import {
    searchNearbyPlaces
  } from '../services/geoapify.service.js'
  
  import {
    computeRoute
  } from '../services/routing.service.js'
  
  /**
   * Resolves a named location using validated request data.
   * Supports category constraints and candidate confirmation.
   *
   * @param {import('express').Request} req - HTTP request.
   * @param {import('express').Response} res - HTTP response.
   * @returns {Promise<void>}
   */
  export async function resolveLocationController(req, res) {
  
    const {
      query,
      origin = null,
      confirmedPlaceId = null,
      expectedCategory = null
    } = req.validatedBody
  
    const result = await resolveLocation(
      query,
      origin,
      confirmedPlaceId,
      expectedCategory
    )
  
    res.status(200).json(result)
  }
  
  /**
   * Searches for nearby establishments within the requested radius.
   *
   * @param {import('express').Request} req - HTTP request.
   * @param {import('express').Response} res - HTTP response.
   * @returns {Promise<void>}
   */
  export async function nearbyPlacesController(req, res) {
  
    const places = await searchNearbyPlaces(
      req.validatedBody
    )
  
    res.status(200).json({
      status: 'success',
      count: places.length,
      places
    })
  }
  
  /**
   * Plans a single-destination or multi-stop journey.
   * Returns either a completed journey or a clarification response.
   *
   * @param {import('express').Request} req - HTTP request.
   * @param {import('express').Response} res - HTTP response.
   * @returns {Promise<void>}
   */
  export async function planJourneyController(req, res) {
    const result = await planJourney(
      req.validatedBody
    )
  
    const response = attachPlanId(
      req.sessionId,
      result,
      'manual'
    )
  
    res.set('Cache-Control', 'no-store')
  
    return res.status(200).json(response)
  }
  
  /**
   * Computes a route between supplied geographical coordinates.
   *
   * @param {import('express').Request} req - HTTP request.
   * @param {import('express').Response} res - HTTP response.
   * @returns {Promise<void>}
   */
  export async function computeRouteController(req, res) {
  
    const {
      points,
      profile
    } = req.validatedBody
  
    const route = await computeRoute(
      points,
      profile
    )
  
    res.status(200).json({
      status: 'success',
      route
    })
  }