
/**
 * @file test-navigation-api.js
 * @description Integration tests for navigation REST endpoints.
 * Requires the backend server to be running.
 */

import assert from 'node:assert/strict'

const BASE_URL = 'http://localhost:5000/api/navigation'

const origin = {
  latitude: 47.5735,
  longitude: -52.7326
}

const destination = {
  latitude: 47.5613565,
  longitude: -52.7539426
}

/**
 * Sends a JSON request to a navigation endpoint.
 *
 * @param {string} endpoint - Navigation endpoint.
 * @param {object} body - Request payload.
 * @returns {Promise<object>} HTTP status and response data.
 */
async function request(endpoint, body) {
  const response = await fetch(`${BASE_URL}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90000)
  })

  return {
    status: response.status,
    data: await response.json()
  }
}

/**
 * Verifies the normalized route response.
 *
 * @param {object} route - Computed route.
 * @param {number} expectedPoints - Expected location count.
 */
function validateRoute(route, expectedPoints) {
  assert.equal(route.provider, 'openrouteservice')
  assert.equal(route.waypointCount, expectedPoints)
  assert.equal(route.segments.length, expectedPoints - 1)

  assert.ok(route.distanceMeters > 0)
  assert.ok(route.durationSeconds > 0)

  assert.equal(route.geometry.type, 'LineString')
  assert.ok(route.geometry.coordinates.length >= 2)
}

/**
 * Executes navigation API integration tests sequentially.
 */
async function runTests() {

  console.log('\nTEST 1: Resolve named location')

  const resolved = await request('resolve', {
    query: 'Avalon Mall',
    origin,
    expectedCategory: 'commercial.shopping_mall'
  })

  assert.equal(resolved.status, 200)
  assert.equal(resolved.data.status, 'resolved')
  assert.equal(resolved.data.location.name, 'Avalon Mall')
  assert.ok(resolved.data.location.placeId)

  console.log('PASS: Location resolved')


  console.log('\nTEST 2: Nearby coffee shops')

  const nearby = await request('nearby', {
    category: 'coffee',
    ...origin,
    radius: 3000,
    limit: 5
  })

  assert.equal(nearby.status, 200)
  assert.equal(nearby.data.status, 'success')
  assert.ok(nearby.data.count > 0)
  assert.ok(nearby.data.count <= 5)
  assert.equal(nearby.data.count, nearby.data.places.length)

  console.log(`PASS: ${nearby.data.count} nearby places returned`)


  console.log('\nTEST 3: Direct coordinate-based route')

  const direct = await request('route', {
    points: [
      { name: 'Origin', ...origin },
      { name: 'Avalon Mall', ...destination }
    ]
  })

  assert.equal(direct.status, 200)
  assert.equal(direct.data.status, 'success')

  validateRoute(direct.data.route, 2)

  console.log('PASS: Direct route computed')


  console.log('\nTEST 4: Single-destination journey')

  const single = await request('plan', {
    origin,
    destination: 'Avalon Mall'
  })

  assert.equal(single.status, 200)
  assert.equal(single.data.status, 'success')
  assert.equal(single.data.destination.name, 'Avalon Mall')

  validateRoute(single.data.route, 2)

  console.log('PASS: Single-destination journey')


  console.log('\nTEST 5: Multi-stop journey')

  const multi = await request('plan', {
    origin,
    destination: 'Avalon Mall',
    waypoints: [
      'The Rooms',
      'Bannerman Park'
    ],
    expectedCategories: {
      0: 'entertainment.museum',
      1: 'leisure.park'
    }
  })

  assert.equal(multi.status, 200)
  assert.equal(multi.data.status, 'success')
  assert.equal(multi.data.waypoints.length, 2)

  assert.equal(multi.data.waypoints[0].name, 'The Rooms')
  assert.equal(multi.data.waypoints[1].name, 'Bannerman Park')
  assert.equal(multi.data.destination.name, 'Avalon Mall')

  validateRoute(multi.data.route, 4)

  console.log('PASS: Multi-stop journey')
  console.log({
    distanceKm: multi.data.route.distanceKm,
    durationMinutes: multi.data.route.durationMinutes,
    segments: multi.data.route.segments.length
  })


  console.log('\nTEST 6: Ambiguous location')

  const ambiguous = await request('resolve', {
    query: 'The Rooms',
    origin
  })

  assert.equal(ambiguous.status, 200)
  assert.equal(ambiguous.data.status, 'clarification_required')
  assert.ok(ambiguous.data.candidates.length >= 2)

  console.log('PASS: Clarification required')


  console.log('\nTEST 7: Candidate confirmation')

  const candidate = ambiguous.data.candidates.find(
    place => place.categories.includes('entertainment.museum')
  )

  assert.ok(candidate)

  const confirmed = await request('resolve', {
    query: 'The Rooms',
    origin,
    confirmedPlaceId: candidate.placeId
  })

  assert.equal(confirmed.status, 200)
  assert.equal(confirmed.data.status, 'resolved')
  assert.equal(
    confirmed.data.location.placeId,
    candidate.placeId
  )

  console.log('PASS: Selected candidate confirmed')


  console.log('\nTEST 8: Invalid candidate confirmation')

  const invalidConfirmation = await request('resolve', {
    query: 'The Rooms',
    origin,
    confirmedPlaceId: 'invalid-place-id'
  })

  assert.equal(invalidConfirmation.status, 400)
  assert.equal(
    invalidConfirmation.data.code,
    'INVALID_REQUEST'
  )

  console.log('PASS: Invalid confirmation rejected')


  console.log('\nTEST 9: Unsupported nearby category')

  const invalidCategory = await request('nearby', {
    category: 'unsupported-category',
    ...origin
  })

  assert.equal(invalidCategory.status, 400)
  assert.equal(
    invalidCategory.data.code,
    'VALIDATION_ERROR'
  )

  console.log('PASS: Unsupported category rejected')


  console.log('\nTEST 10: Invalid location constraint index')

  const invalidIndex = await request('plan', {
    origin,
    destination: 'Avalon Mall',
    expectedCategories: {
      99: 'entertainment.museum'
    }
  })

  assert.equal(invalidIndex.status, 400)
  assert.equal(
    invalidIndex.data.code,
    'VALIDATION_ERROR'
  )

  console.log('PASS: Invalid index rejected')


  console.log('\nTEST 11: Unexpected request field')

  const unexpectedField = await request('resolve', {
    query: 'Avalon Mall',
    origin,
    unauthorizedField: true
  })

  assert.equal(unexpectedField.status, 400)
  assert.equal(
    unexpectedField.data.code,
    'VALIDATION_ERROR'
  )

  console.log('PASS: Unexpected field rejected')


  console.log('\nPASS: All 11 navigation API tests')
}

runTests().catch(error => {
  console.error('\nFAIL:', error.message)
  process.exitCode = 1
})