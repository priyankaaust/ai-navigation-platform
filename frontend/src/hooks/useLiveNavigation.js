/**
 * @file useLiveNavigation.js
 * @description Manages live GPS tracking, route progress,
 * deviation detection and automatic route recalculation.
 */

import { useState, useRef, useEffect } from 'react'

import { calculateRoute } from '../services/navigation.api'

const CONFIG = Object.freeze({
  maxAccuracy: 50,
  offRouteDistance: 75,
  requiredReadings: 2,
  rerouteCooldown: 30000,
  stopRadius: 50,
  gpsTimeout: 10000
})

const INITIAL_STATE = {
  active: false,
  position: null,
  message: '',
  rerouting: false
}

/**
 * Converts a geographic point into approximate local
 * metre coordinates relative to a reference location.
 */
function project(point, reference) {

  const scale = Math.PI / 180 * 6371000

  return [
    (point.longitude - reference.longitude) *
      scale *
      Math.cos(reference.latitude * Math.PI / 180),

    (point.latitude - reference.latitude) * scale
  ]
}

/**
 * Estimates the distance between two nearby locations.
 */
function distanceBetween(first, second) {

  const [x, y] = project(first, second)

  return Math.hypot(x, y)
}

/**
 * Measures the distance from a GPS position to the
 * nearest route segment and estimates route progress.
 */
export function measureRoute(position, coordinates) {

  let nearestDistance = Infinity
  let travelled = 0
  let totalLength = 0

  for (let i = 0; i < coordinates.length - 1; i++) {

    const first = project({
      longitude: coordinates[i][0],
      latitude: coordinates[i][1]
    }, position)

    const second = project({
      longitude: coordinates[i + 1][0],
      latitude: coordinates[i + 1][1]
    }, position)

    const dx = second[0] - first[0]
    const dy = second[1] - first[1]

    const lengthSquared = dx * dx + dy * dy

    if (lengthSquared === 0) continue

    const length = Math.sqrt(lengthSquared)

    const t = Math.max(0, Math.min(1,
      -(first[0] * dx + first[1] * dy) /
        lengthSquared
    ))

    const distance = Math.hypot(
      first[0] + t * dx,
      first[1] + t * dy
    )

    if (distance < nearestDistance) {

      nearestDistance = distance
      travelled = totalLength + t * length
    }

    totalLength += length
  }

  return {
    distanceMeters: nearestDistance,
    remainingFraction: totalLength > 0
      ? Math.max(0, 1 - travelled / totalLength)
      : null
  }
}

/**
 * Converts a location into the routing API request format.
 */
function routePoint(location) {

  return {
    name: location.name || 'Current location',
    latitude: location.latitude,
    longitude: location.longitude
  }
}

/**
 * Provides live tracking controls and derived navigation state.
 */
export default function useLiveNavigation() {

  const runRef = useRef(null)

  const [live, setLive] = useState(INITIAL_STATE)

  /**
   * Publishes current tracking information to React.
   */
  function publish(run) {

    if (runRef.current !== run) return

    const measurement = run.position
      ? measureRoute(
          run.position,
          run.route.geometry.coordinates
        )
      : null

    const offRoute =
      measurement &&
      measurement.distanceMeters >
        CONFIG.offRouteDistance

    const usableEstimate =
      measurement &&
      measurement.remainingFraction !== null &&
      !offRoute &&
      !run.pending

    const remainingDistance = usableEstimate
      ? run.route.distanceKm *
        measurement.remainingFraction
      : null

    const remainingDriving = usableEstimate
      ? run.route.durationMinutes *
        measurement.remainingFraction
      : null

    const stopMinutes = run.stops.reduce(
      (total, stop) =>
        total + (stop.durationMinutes ?? 0),
      0
    )

    const unknownStopDuration = run.stops.some(
      stop => stop.durationMinutes == null
    )

    const remainingTotal =
      remainingDriving !== null && !unknownStopDuration
        ? remainingDriving + stopMinutes
        : null

    const elapsedMinutes =
      (Date.now() - run.startedAt) / 60000

    const remainingLimit = run.maxTotalMinutes !== null
      ? run.maxTotalMinutes - elapsedMinutes
      : null

    const nextLocation =
      run.stops[0]?.location || run.destination

    const nearNext = Boolean(
      run.position &&
      distanceBetween(run.position, nextLocation) <=
        CONFIG.stopRadius
    )

    setLive({
      active: true,
      position: run.position,
      message: run.message,
      rerouting: run.pending,
      rerouteCount: run.rerouteCount,

      // Distinguish provider estimates from GPS-based progress
      simulationEnabled: run.simulationEnabled ?? false,

      providerDistanceKm: run.route.distanceKm,

      providerDurationMinutes: run.route.durationMinutes,

      gpsEstimateAvailable: Boolean(usableEstimate),

      deviationMeters:
        measurement?.distanceMeters ?? null,

      remainingDistance,
      remainingDriving,
      remainingTotal,
      remainingLimit,
      unknownStopDuration,

      remainingStops: run.stops,
      nearNext,

      destination: run.destination,

      mapJourney: {
        origin: run.origin,
        destination: run.destination,
        stops: run.stops,
        route: run.route
      }
    })
  }

  /**
   * Recalculates the route using the latest GPS position,
   * remaining stops and original destination.
   */
  async function reroute(run, remainingStops) {

    if (
      runRef.current !== run ||
      run.pending ||
      !run.position
    ) return

    const currentPosition = routePoint(run.position)

    run.pending = true
    run.lastRerouteAt = Date.now()
    run.message = 'Recalculating remaining journey...'

    publish(run)

    try {

      const points = [
        currentPosition,
        ...remainingStops.map(stop =>
          routePoint(stop.location)
        ),
        routePoint(run.destination)
      ]

      const result = await calculateRoute(
        points,
        run.profile
      )

      if (runRef.current !== run) return

      if (
        result.status !== 'success' ||
        result.route?.geometry?.coordinates?.length < 2 ||
        !Array.isArray(result.route?.geometry?.coordinates) ||
        !Number.isFinite(result.route.distanceKm) ||
        !Number.isFinite(result.route.durationMinutes)
      ) {
        throw new Error('Invalid recalculated route')
      }

      run.route = result.route
      run.origin = currentPosition
      run.stops = remainingStops

      run.offRouteReadings = 0
      run.rerouteCount += 1

      run.message = 'Remaining route updated successfully.'

    } catch {

      run.message =
        'Unable to recalculate route. Previous route retained.'

    } finally {

      run.pending = false
      publish(run)
    }
  }

  /**
   * Processes a GPS reading and detects route deviation.
   */
  function handlePosition(run, reading) {

    if (runRef.current !== run) return

    const { latitude, longitude, accuracy } =
      reading.coords

    console.table({
        latitude,
        longitude,
        accuracyMeters: accuracy,
        maximumAllowedAccuracy: CONFIG.maxAccuracy,
        accepted: accuracy <= CONFIG.maxAccuracy
      })

    if (
      !Number.isFinite(accuracy) ||
      accuracy > CONFIG.maxAccuracy
    ) {

      run.position = null
      run.offRouteReadings = 0
      run.message = 'GPS accuracy is insufficient.'

      publish(run)
      return
    }

    run.position = {
      latitude,
      longitude,
      accuracy
    }

    run.lastFixAt = Date.now()

    const measurement = measureRoute(
      run.position,
      run.route.geometry.coordinates
    )

    if (!run.pending) {

      if (
        measurement.distanceMeters >
        CONFIG.offRouteDistance + accuracy
      ) {

        run.offRouteReadings += 1

        run.message = 'Possible route deviation detected.'

        const cooldownComplete =
          Date.now() - run.lastRerouteAt >=
            CONFIG.rerouteCooldown

        if (
          run.offRouteReadings >= CONFIG.requiredReadings &&
          cooldownComplete
        ) {

          void reroute(run, run.stops)
          return
        }

      } else {

        run.offRouteReadings = 0

        run.message =
          measurement.distanceMeters <= CONFIG.offRouteDistance
            ? 'Live location updated.'
            : 'Route deviation uncertain; waiting for a better GPS reading.'
      }
    }

    publish(run)
  }

  /**
   * Starts GPS monitoring for a successfully planned journey.
   */
  function start(journey) {

    if (runRef.current) return

    if (
      journey?.status !== 'success' ||
      journey.savedTripId ||
      !journey.destination ||
      !Array.isArray(journey.route?.geometry?.coordinates) ||
      journey.route.geometry.coordinates.length < 2
    ) {

      setLive({
        ...INITIAL_STATE,
        message: 'Please generate a fresh, valid journey first.'
      })

      return
    }

    if (!navigator.geolocation) {

      setLive({
        ...INITIAL_STATE,
        message: 'Geolocation is not supported by this browser.'
      })

      return
    }

    const stops = journey.stops?.length
      ? journey.stops
      : (journey.waypoints ?? []).map(location => ({
          location,
          durationMinutes: null,
          required: true
        }))

    const run = {

      route: journey.route,
      origin: journey.origin,
      destination: journey.destination,
      stops,

      profile:
        journey.route.profile ||
        journey.intent?.profile ||
        'driving-car',

      maxTotalMinutes:
        journey.evaluation?.maxTotalMinutes ??
        journey.intent?.constraints?.maxTotalMinutes ??
        null,

      position: null,
      startedAt: Date.now(),
      lastFixAt: 0,
      lastRerouteAt: 0,
      offRouteReadings: 0,
      rerouteCount: 0,

      pending: false,
      watchId: null,
      message: 'Waiting for GPS location...'
    }

    runRef.current = run

    publish(run)

    // Development-only GPS simulation
    const simulationEnabled =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search)
      .get('simulateGps') === '1'

    if (simulationEnabled) {

    run.simulationEnabled = true

    const coordinates = run.route.geometry.coordinates

    window.navTest = {

      // Simulate a GPS position on the original route
      onRoute(progress = 0) {

        const fraction = Math.max(0, Math.min(1, progress))

        const index = Math.floor(
          fraction * (coordinates.length - 1)
        )

        const [longitude, latitude] = coordinates[index]

        handlePosition(run, {
          coords: {
            latitude,
            longitude,
            accuracy: 10
          }
        })
      },

      // Simulate a position outside the original route
      offRoute() {

        const coordinates = run.route.geometry.coordinates
        const maxLatitude = Math.max(
          ...coordinates.map(point => point[1])
        )

        const longitude = coordinates[0][0]

        handlePosition(run, {
          coords: {
            latitude: maxLatitude + 0.003,
            longitude,
            accuracy: 10
          }
        })
      },

      // Simulate a specific GPS reading
      move(latitude, longitude, accuracy = 10) {

        handlePosition(run, {
          coords: {
            latitude,
            longitude,
            accuracy
          }
        })
      }
    }

    run.message = 'GPS SIMULATION MODE — not actual GPS'

    publish(run)

    console.log('GPS simulator initialized')

    return
    }

    try {

      run.watchId = navigator.geolocation.watchPosition(

        reading => handlePosition(run, reading),

        error => {

          if (runRef.current !== run) return

          if (error.code === 1) {

            stop('Location permission denied.')
            return
          }

          run.position = null
          run.offRouteReadings = 0

          run.message =
            'GPS location unavailable. Waiting for a new reading.'

          publish(run)
        },

        {
          enableHighAccuracy: true,
          timeout: CONFIG.gpsTimeout,
          maximumAge: 0
        }
      )

    } catch {

      stop('Unable to start live location tracking.')
    }
  }

  /**
   * Confirms a stop visit and recalculates the remaining route.
   * This action should only be performed while stationary.
   */
  function markNextStopVisited() {

    const run = runRef.current

    if (
      !run ||
      !run.position ||
      run.pending ||
      run.stops.length === 0
    ) return

    const nextStop = run.stops[0]

    if (
      Date.now() - run.lastFixAt > CONFIG.gpsTimeout ||
      distanceBetween(
        run.position,
        nextStop.location
      ) > CONFIG.stopRadius
    ) {

      run.message =
        'A recent GPS reading near the next stop is required.'

      publish(run)
      return
    }

    void reroute(run, run.stops.slice(1))
  }

  /**
   * Stops GPS monitoring and discards live tracking state.
   */
  function stop(message = 'Live tracking stopped.') {

    const run = runRef.current

    runRef.current = null

    if (run?.watchId != null) {

      navigator.geolocation.clearWatch(run.watchId)
    }

    setLive({
      ...INITIAL_STATE,
      message
    })
  }

  /**
   * Releases GPS resources when the component unmounts.
   */
  useEffect(() => {

    return () => {

      const run = runRef.current

      runRef.current = null

      if (run?.watchId != null) {

        navigator.geolocation.clearWatch(run.watchId)
      }
    }

  }, [])

  return {
    ...live,
    start,
    stop,
    markNextStopVisited
  }
}