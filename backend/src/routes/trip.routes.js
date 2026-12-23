
import { Router } from 'express'

import {
  sessionMiddleware
} from '../middleware/session.middleware.js'

import {
  validateRequest
} from '../middleware/validate-request.js'

import {
  saveTripSchema
} from '../validators/trip.validator.js'

import {
  saveTripController,
  listTripsController,
  getTripController,
  deleteTripController
} from '../controllers/trip.controller.js'

const router = Router()

const allowedOrigin =
  process.env.FRONTEND_URL ||
  'http://localhost:5173'

// Prevent caching of private journey information.
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

// Reject unexpected browser origins for mutations.
router.use((req, res, next) => {
  if (['POST', 'DELETE'].includes(req.method)) {
    const origin = req.get('Origin')

    if (origin && origin !== allowedOrigin) {
      return res.status(403).json({
        error: 'Untrusted request origin'
      })
    }
  }

  next()
})

router.use(sessionMiddleware)

router.post(
  '/',
  validateRequest(saveTripSchema),
  saveTripController
)

router.get('/', listTripsController)

router.get('/:id', getTripController)

router.delete('/:id', deleteTripController)

export default router