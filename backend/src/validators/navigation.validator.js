
/**
 * @file navigation.validator.js
 * @description Zod schemas for validating navigation API
 * requests before invoking application services.
 */

import { z } from 'zod'

/**
 * Validates geographical coordinates.
 */
const coordinateSchema = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180)
})

/**
 * Validates a location search query.
 */
const locationQuerySchema = z.string()
  .trim()
  .min(1)
  .max(300)

/**
 * Validates a provider-generated place identifier.
 */
const placeIdSchema = z.string()
  .trim()
  .min(1)
  .max(512)

/**
 * Validates a provider entity category.
 */
const entityCategorySchema = z.string()
  .trim()
  .min(1)
  .max(100)

/**
 * Restricts routing to supported transportation profiles.
 */
const routingProfileSchema = z.enum([
  'driving-car',
  'cycling-regular',
  'foot-walking'
])

/**
 * Restricts nearby-place searches to supported categories.
 */
const nearbyCategorySchema = z.enum([
  'gas',
  'coffee',
  'pharmacy',
  'restaurant',
  'supermarket',
  'parking'
])

/**
 * Validates a zero-based location index.
 */
const locationIndexSchema = z.string()
  .regex(/^(0|[1-9]\d*)$/)

/**
 * Validates a named location resolution request.
 */
export const resolveLocationSchema = z.strictObject({
  query: locationQuerySchema,
  origin: coordinateSchema.optional(),
  confirmedPlaceId: placeIdSchema.optional(),
  expectedCategory: entityCategorySchema.optional()
})

/**
 * Validates a nearby-place search request.
 */
export const nearbyPlacesSchema = z.strictObject({
  category: nearbyCategorySchema,
  latitude: coordinateSchema.shape.latitude,
  longitude: coordinateSchema.shape.longitude,
  radius: z.number().min(100).max(10000).default(3000),
  limit: z.number().int().min(1).max(10).default(5)
})

/**
 * Validates a single-destination or multi-stop journey.
 * Also verifies that location constraint indexes refer
 * to existing waypoints or the final destination.
 */
export const planJourneySchema = z.strictObject({
  origin: coordinateSchema,
  destination: locationQuerySchema,

  waypoints: z.array(locationQuerySchema)
    .max(8)
    .default([]),

  profile: routingProfileSchema.default('driving-car'),

  confirmedLocations: z.record(
    locationIndexSchema,
    placeIdSchema
  ).default({}),

  expectedCategories: z.record(
    locationIndexSchema,
    entityCategorySchema
  ).default({})

}).superRefine((data, ctx) => {

  const locationCount = data.waypoints.length + 1

  for (const field of [
    'confirmedLocations',
    'expectedCategories'
  ]) {

    for (const index of Object.keys(data[field])) {

      if (Number(index) >= locationCount) {
        ctx.addIssue({
          code: 'custom',
          path: [field, index],
          message: 'Location index is out of range'
        })
      }
    }
  }
})

/**
 * Validates a coordinate-based routing point.
 */
const routePointSchema = coordinateSchema.extend({
  name: z.string().trim().min(1).max(300).optional()
})

/**
 * Validates a direct route computation request.
 */
export const computeRouteSchema = z.strictObject({
  points: z.array(routePointSchema)
    .min(2)
    .max(10),

  profile: routingProfileSchema.default('driving-car')
})