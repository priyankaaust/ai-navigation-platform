
import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import pool from '../src/config/database.js'

import {
  saveTrip,
  listTrips,
  getTrip,
  deleteTrip
} from '../src/repositories/trip.repository.js'

const sessionIds = []

async function createSession() {
  const result = await pool.query(
    `INSERT INTO sessions DEFAULT VALUES
     RETURNING id`
  )

  const id = result.rows[0].id
  sessionIds.push(id)

  return id
}

// Synthetic database test fixture.
// Not a verified real-world navigation result.
const journey = {
  origin: {
    name: 'Test origin',
    latitude: 47.56,
    longitude: -52.71
  },

  destination: {
    name: 'Test destination',
    placeId: 'test-destination'
  },

  stops: [
    {
      location: {
        name: 'Test fuel stop',
        placeId: 'test-fuel'
      },
      category: 'gas',
      durationMinutes: 5,
      required: true
    },
    {
      location: {
        name: 'Test coffee stop',
        placeId: 'test-coffee'
      },
      category: 'coffee',
      durationMinutes: 10,
      required: false
    }
  ],

  route: {
    distanceMeters: 3500,
    durationSeconds: 600
  },

  intent: {
    constraints: {
      maxTotalMinutes: 30,
      deadlineType: 'hard'
    }
  }
}

async function runTests() {
  const sessionA = await createSession()
  const sessionB = await createSession()

  const key = randomUUID()

  const saved = await saveTrip({
    sessionId: sessionA,
    journey,
    mode: 'ai',
    idempotencyKey: key
  })

  assert.ok(saved.id)
  assert.equal(saved.duplicate, false)

  console.log('PASS 1: Trip saved successfully')

  const stops = await pool.query(
    `SELECT stop_type, stop_order
     FROM stops
     WHERE trip_id = $1
     ORDER BY stop_order`,
    [saved.id]
  )

  assert.equal(stops.rowCount, 2)
  assert.equal(stops.rows[0].stop_type, 'fuel')
  assert.equal(stops.rows[1].stop_type, 'coffee')

  console.log('PASS 2: Ordered stops saved')

  const duplicate = await saveTrip({
    sessionId: sessionA,
    journey,
    mode: 'ai',
    idempotencyKey: key
  })

  assert.equal(duplicate.id, saved.id)
  assert.equal(duplicate.duplicate, true)

  console.log('PASS 3: Duplicate save prevented')

  const history = await listTrips(sessionA)

  assert.equal(history.length, 1)
  assert.equal(history[0].id, saved.id)

  console.log('PASS 4: History retrieved')

  const details = await getTrip(sessionA, saved.id)

  assert.equal(
    details.journey_snapshot.destination.name,
    journey.destination.name
  )

  console.log('PASS 5: Journey snapshot retrieved')

  const unauthorized = await getTrip(
    sessionB,
    saved.id
  )

  assert.equal(unauthorized, null)

  console.log('PASS 6: Unauthorized read prevented')

  const unauthorizedDelete = await deleteTrip(
    sessionB,
    saved.id
  )

  assert.equal(unauthorizedDelete, false)

  console.log('PASS 7: Unauthorized deletion prevented')

  const invalidJourney = {
    ...journey,
    stops: [
      ...journey.stops,
      {
        location: { name: 'Invalid stop' },
        category: 'coffee',
        durationMinutes: -1,
        required: true
      }
    ]
  }

  const invalidKey = randomUUID()

  await assert.rejects(
    () => saveTrip({
      sessionId: sessionA,
      journey: invalidJourney,
      mode: 'ai',
      idempotencyKey: invalidKey
    }),
    error => error.code === '23514'
  )

  const rolledBack = await pool.query(
    `SELECT id FROM trips
     WHERE session_id = $1
       AND idempotency_key = $2`,
    [sessionA, invalidKey]
  )

  assert.equal(rolledBack.rowCount, 0)

  console.log('PASS 8: Transaction rollback verified')

  const deleted = await deleteTrip(
    sessionA,
    saved.id
  )

  assert.equal(deleted, true)

  console.log('PASS 9: Authorized deletion successful')

  const remaining = await pool.query(
    `SELECT id FROM stops WHERE trip_id = $1`,
    [saved.id]
  )

  assert.equal(remaining.rowCount, 0)

  console.log('PASS 10: Cascade deletion verified')

  console.log('\nAll 10 repository tests passed.')
}

try {
  await runTests()
} catch (error) {
  console.error('Repository test failed:', error)
  process.exitCode = 1
} finally {
  try {
    await pool.query(
      `DELETE FROM sessions
       WHERE id = ANY($1::uuid[])`,
      [sessionIds]
    )
  } finally {
    await pool.end()
  }
}