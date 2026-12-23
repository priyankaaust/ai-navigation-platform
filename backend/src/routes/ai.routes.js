
/**
 * @file ai.routes.js
 * @description REST endpoints for AI journey planning.
 */

import { Router } from 'express'
import {
    sessionMiddleware
  } from '../middleware/session.middleware.js'

import {
  rateLimit
} from 'express-rate-limit'

import {
  validateRequest
} from '../middleware/validate-request.js'

import {
  aiPlanRequestSchema
} from '../validators/ai.validator.js'

import {
  planAIController
} from '../controllers/ai.controller.js'

const router = Router()

const aiRateLimiter = rateLimit({

  windowMs: 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    error: 'Too many AI requests. Please try again shortly.',
    code: 'AI_RATE_LIMIT_EXCEEDED'
  }
})

router.post(
    '/plan',
    aiRateLimiter,
    validateRequest(aiPlanRequestSchema),
    sessionMiddleware,
    planAIController
  )

export default router