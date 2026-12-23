
import { z } from 'zod'

export const saveTripSchema = z.strictObject({
  planId: z.uuid(),

  idempotencyKey: z.uuid(),

  confirmed: z.literal(true)
})

export const tripIdSchema = z.uuid()