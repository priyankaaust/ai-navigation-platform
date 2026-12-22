
/**
 * @file ai.validator.js
 * @description Request validation for AI planning endpoints.
 */

import { z } from 'zod'

const coordinateSchema = z.strictObject({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180)
})

const locationKeySchema = z.string().regex(
  /^(destination|stop_[0-7])$/
)

export const aiPlanRequestSchema = z.strictObject({

  request: z.string()
    .trim()
    .min(1)
    .max(2000),

  origin: coordinateSchema,

  confirmedLocations: z.record(
    locationKeySchema,
    z.string().trim().min(1).max(512)
  ).default({})

})