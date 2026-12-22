
/**
 * @file navigation.api.js
 * @description Frontend navigation API integration.
 */

import api from './api'

export async function planAIJourney(
  request,
  origin,
  confirmedLocations = {}
) {

  const response = await api.post('/ai/plan', {
    request,
    origin,
    confirmedLocations
  })

  return response.data
}

export async function planManualJourney(
  origin,
  destination,
  waypoints = [],
  confirmedLocations = {},
  profile = 'driving-car'
) {

  const response = await api.post(
    '/navigation/plan',
    {
      origin,
      destination,
      waypoints,
      confirmedLocations,
      profile
    }
  )

  return response.data
}

export async function calculateRoute(
  points,
  profile = 'driving-car'
) {

  const response = await api.post(
    '/navigation/route',
    {
      points,
      profile
    }
  )

  return response.data
}

export async function resolveLocation(
  query,
  origin = null,
  confirmedPlaceId = null
) {

  const response = await api.post(
    '/navigation/resolve',
    {
      query,
      ...(origin ? { origin } : {}),
      ...(confirmedPlaceId
        ? { confirmedPlaceId }
        : {})
    }
  )

  return response.data
}