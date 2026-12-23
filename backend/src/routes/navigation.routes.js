
/**
 * @file navigation.routes.js
 * @description REST API route definitions for navigation operations.
 * Connects request validation middleware to navigation controllers.
 */

import { Router } from 'express'

import {
  sessionMiddleware
} from '../middleware/session.middleware.js'

import { validateRequest } from '../middleware/validate-request.js'

import {
  resolveLocationSchema,
  nearbyPlacesSchema,
  planJourneySchema,
  computeRouteSchema
} from '../validators/navigation.validator.js'

import {
  resolveLocationController,
  nearbyPlacesController,
  planJourneyController,
  computeRouteController
} from '../controllers/navigation.controller.js'

const router = Router()

/**
 * POST /api/navigation/resolve
 * Resolves a named location or returns clarification candidates.
 */
router.post(
  '/resolve',
  validateRequest(resolveLocationSchema),
  resolveLocationController
)

/**
 * POST /api/navigation/nearby
 * Searches for nearby establishments by category.
 */
router.post(
  '/nearby',
  validateRequest(nearbyPlacesSchema),
  nearbyPlacesController
)

/**
 * POST /api/navigation/plan
 * Plans a single-destination or multi-stop journey.
 */
router.post(
  '/plan',
  validateRequest(planJourneySchema),
  sessionMiddleware,
  planJourneyController
)

/**
 * POST /api/navigation/route
 * Computes a route between geographical coordinates.
 */
router.post(
  '/route',
  validateRequest(computeRouteSchema),
  computeRouteController
)

export default router