
import {
    executeTool
  } from '../ai/tool-registry.js'
  
  import {
    listTrips,
    getTrip,
    deleteTrip
  } from '../repositories/trip.repository.js'
  
  import {
    tripIdSchema
  } from '../validators/trip.validator.js'
  
  export async function saveTripController(req, res) {
    const result = await executeTool(
      'save_trip',
      req.validatedBody,
      {
        sessionId: req.sessionId,
        userConfirmed: true
      }
    )
  
    return res.status(
      result.duplicate ? 200 : 201
    ).json({
      status: 'success',
      trip: result
    })
  }
  
  export async function listTripsController(req, res) {
    const trips = await listTrips(req.sessionId)
  
    return res.json({
      status: 'success',
      count: trips.length,
      trips
    })
  }
  
  export async function getTripController(req, res) {
    const parsed = tripIdSchema.safeParse(req.params.id)
  
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid trip identifier'
      })
    }
  
    const trip = await getTrip(
      req.sessionId,
      parsed.data
    )
  
    if (!trip) {
      return res.status(404).json({
        error: 'Trip not found'
      })
    }
  
    return res.json({
      status: 'success',
      trip
    })
  }
  
  export async function deleteTripController(req, res) {
    const parsed = tripIdSchema.safeParse(req.params.id)
  
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid trip identifier'
      })
    }
  
    const deleted = await deleteTrip(
      req.sessionId,
      parsed.data
    )
  
    if (!deleted) {
      return res.status(404).json({
        error: 'Trip not found'
      })
    }
  
    return res.json({
      status: 'success',
      message: 'Trip deleted successfully'
    })
  }