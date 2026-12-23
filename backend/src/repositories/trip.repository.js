
import pool from '../config/database.js'

function normalizeStopType(category) {
  const types = {
    gas: 'fuel',
    coffee: 'coffee',
    pharmacy: 'pharmacy',
    charging: 'charging',
    restaurant: 'restaurant'
  }

  return Object.hasOwn(types, category)
    ? types[category]
    : 'other'
}

/**
 * Saves a confirmed journey and its stops
 * within a single database transaction.
 */
export async function saveTrip({
  sessionId,
  journey,
  mode,
  idempotencyKey
}) {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const snapshot = {
      origin: journey.origin,
      destination: journey.destination,
      stops: journey.stops ?? [],
      waypoints: journey.waypoints ?? [],
      route: journey.route,
      evaluation: journey.evaluation ?? null
    }

    const result = await client.query(
      `INSERT INTO trips (
        session_id,
        destination_name,
        destination_place_id,
        constraints,
        distance_meters,
        duration_seconds,
        status,
        idempotency_key,
        journey_snapshot,
        planning_mode
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, 'confirmed', $7, $8, $9
      )
      ON CONFLICT (session_id, idempotency_key)
      DO NOTHING
      RETURNING id, created_at`,
      [
        sessionId,
        journey.destination.name ||
          journey.destination.address,
        journey.destination.placeId ?? null,
        JSON.stringify(
          journey.intent?.constraints ?? {}
        ),
        Math.round(journey.route.distanceMeters),
        Math.round(journey.route.durationSeconds),
        idempotencyKey,
        JSON.stringify(snapshot),
        mode
      ]
    )

    // Repeated submission of an existing save request.
    if (result.rowCount === 0) {
      const existing = await client.query(
        `SELECT id, created_at
         FROM trips
         WHERE session_id = $1
           AND idempotency_key = $2`,
        [sessionId, idempotencyKey]
      )

      await client.query('COMMIT')

      return {
        ...existing.rows[0],
        duplicate: true
      }
    }

    const trip = result.rows[0]

    const stops = journey.stops ??
      (journey.waypoints ?? []).map(location => ({
        location,
        category: null,
        durationMinutes: 0,
        required: true
      }))

    for (let index = 0; index < stops.length; index++) {
      const stop = stops[index]

      await client.query(
        `INSERT INTO stops (
          trip_id,
          stop_order,
          place_id,
          place_name,
          stop_type,
          visit_duration_minutes,
          is_required
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          trip.id,
          index + 1,
          stop.location.placeId ?? null,
          stop.location.name ||
            stop.location.address,
          normalizeStopType(stop.category),
          stop.durationMinutes ?? 0,
          stop.required ?? true
        ]
      )
    }

    await client.query('COMMIT')

    return {
      ...trip,
      duplicate: false
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

/**
 * Lists journeys belonging to the current session.
 */
export async function listTrips(sessionId) {
  const result = await pool.query(
    `SELECT
       id,
       destination_name,
       distance_meters,
       duration_seconds,
       planning_mode,
       status,
       created_at
     FROM trips
     WHERE session_id = $1
     ORDER BY created_at DESC
     LIMIT 100`,
    [sessionId]
  )

  return result.rows
}

/**
 * Retrieves one journey with ownership validation.
 */
export async function getTrip(sessionId, tripId) {
  const result = await pool.query(
    `SELECT
       id,
       destination_name,
       planning_mode,
       journey_snapshot,
       created_at
     FROM trips
     WHERE id = $1
       AND session_id = $2`,
    [tripId, sessionId]
  )

  return result.rows[0] ?? null
}

/**
 * Deletes a journey owned by the current session.
 * Associated stops are deleted by ON DELETE CASCADE.
 */
export async function deleteTrip(sessionId, tripId) {
  const result = await pool.query(
    `DELETE FROM trips
     WHERE id = $1
       AND session_id = $2
     RETURNING id`,
    [tripId, sessionId]
  )

  return result.rowCount > 0
}