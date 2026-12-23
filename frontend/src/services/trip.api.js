
import api from './api'

export async function initializeSession() {
  const response = await api.get('/session')
  return response.data
}

export async function saveJourney(
  planId,
  idempotencyKey
) {
  const response = await api.post('/trips', {
    planId,
    idempotencyKey,
    confirmed: true
  })

  return response.data
}

export async function fetchTrips() {
  const response = await api.get('/trips')
  return response.data
}

export async function fetchTrip(tripId) {
  const response = await api.get(
    `/trips/${tripId}`
  )

  return response.data
}

export async function removeTrip(tripId) {
  const response = await api.delete(
    `/trips/${tripId}`
  )

  return response.data
}