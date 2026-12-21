
/**
 * @file test-navigation-service.js
 * @description Integration tests for navigation orchestration,
 * location resolution, clarification and input validation.
 */

import assert from 'node:assert/strict'

import {
  resolveLocation,
  planJourney
} from '../src/services/navigation.service.js'

const origin = {
  latitude: 47.5735,
  longitude: -52.7326
}

/**
 * Executes navigation service integration tests
 * and verifies expected application behaviour.
 *
 * @returns {Promise<void>}
 */
async function runTests() {
  console.log('\n=== SVC-003: Navigation Service Test ===')

  // Test 1: Resolve a known location
  console.log('\nTest 1: Known location resolution')

  const location = await resolveLocation('Avalon Mall')

  console.log(location)

  assert.equal(location.status, 'resolved')
  assert.ok(location.location.placeId)

  console.log('PASS: Known location resolved')

  // Test 2: Single-destination journey
  console.log('\nTest 2: Single-destination journey')

  const journey = await planJourney({
    origin,
    destination: 'Avalon Mall'
  })

  assert.equal(journey.status, 'success')
  assert.equal(journey.route.segments.length, 1)
  assert.ok(journey.route.distanceMeters > 0)
  assert.ok(journey.route.durationSeconds > 0)

  console.table({
    destination: journey.destination.name,
    distance_km: journey.route.distanceKm.toFixed(2),
    duration_min: journey.route.durationMinutes.toFixed(2)
  })

  console.log('PASS: Single-destination journey')

  // Test 3: Multi-stop journey
  console.log('\nTest 3: Multi-stop journey')

  const multiStop = await planJourney({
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

 


  assert.equal(multiStop.status, 'success')
  assert.equal(multiStop.waypoints.length, 2)
  assert.equal(multiStop.route.segments.length, 3)

  assert.equal(
    multiStop.waypoints[0].name,
    'The Rooms'
  )
  
  assert.equal(
    multiStop.waypoints[0].category,
    'entertainment.museum'
  )
  
  assert.equal(
    multiStop.waypoints[1].name,
    'Bannerman Park'
  )
  
  assert.equal(
    multiStop.waypoints[1].category,
    'leisure.park'
  )
  
  assert.equal(
    multiStop.destination.name,
    'Avalon Mall'
  )
  
  assert.equal(
    multiStop.route.waypointCount,
    4
  )
  
  assert.ok(multiStop.route.distanceMeters > 0)
  assert.ok(multiStop.route.durationSeconds > 0)
  
  assert.equal(
    multiStop.route.geometry.type,
    'LineString'
  )
  
  assert.ok(
    multiStop.route.geometry.coordinates.length >= 2
  )



  console.table(
    multiStop.route.segments.map(segment => ({
      from: segment.from.name,
      to: segment.to.name,
      distance_km: segment.distanceKm.toFixed(2),
      duration_min: segment.durationMinutes.toFixed(2)
    }))
  )

  console.log('PASS: Multi-stop journey')

  // Test 4: Ambiguous destination
  console.log('\nTest 4: Ambiguous destination')

  const ambiguous = await resolveLocation('mall')

  assert.equal(
    ambiguous.status,
    'clarification_required'
  )

  console.log('PASS: Clarification required')

  // Test 5: Invalid origin
  console.log('\nTest 5: Invalid origin')

  await assert.rejects(
    () => planJourney({
      origin: {
        latitude: 999,
        longitude: -52.73
      },
      destination: 'Avalon Mall'
    }),
    error => error.statusCode === 400
  )

  console.log('PASS: Invalid origin rejected')

  // Test 6: Missing destination
  console.log('\nTest 6: Missing destination')

  await assert.rejects(
    () => planJourney({
      origin,
      destination: ''
    }),
    error => error.statusCode === 400
  )

  console.log('PASS: Missing destination rejected')



console.log('\nTest 7: Same name, different entity categories')

const ambiguousRooms = await resolveLocation(
  'The Rooms',
  origin
)

assert.equal(
  ambiguousRooms.status,
  'clarification_required'
)

assert.ok(
  ambiguousRooms.candidates.length >= 2
)

console.table(
  ambiguousRooms.candidates.map(candidate => ({
    name: candidate.name,
    category: candidate.category,
    confidence: candidate.confidence
  }))
)

console.log('PASS: Entity ambiguity detected')


console.log('\nTest 8: Museum category resolution')

const museum = await resolveLocation(
  'The Rooms',
  origin,
  null,
  'entertainment.museum'
)

assert.equal(museum.status, 'resolved')
assert.equal(
  museum.location.category,
  'entertainment.museum'
)

console.log('PASS: Museum correctly resolved')


console.log('\nTest 9: Bus stop category resolution')

const busStop = await resolveLocation(
  'The Rooms',
  origin,
  null,
  'public_transport.bus'
)

assert.equal(busStop.status, 'resolved')
assert.equal(
  busStop.location.category,
  'public_transport.bus'
)

assert.notEqual(
  museum.location.placeId,
  busStop.location.placeId
)

console.log('PASS: Bus stop correctly resolved')


console.log('\nTest 10: User-confirmed location')

const confirmed = await resolveLocation(
  'The Rooms',
  origin,
  museum.location.placeId
)

assert.equal(confirmed.status, 'resolved')

assert.equal(
  confirmed.location.placeId,
  museum.location.placeId
)

console.log('PASS: Confirmed location resolved')


console.log('\nTest 11: Invalid confirmed place ID')

await assert.rejects(
  () => resolveLocation(
    'The Rooms',
    origin,
    'invalid-place-id'
  ),
  error => error.statusCode === 400
)

console.log('PASS: Invalid confirmed place ID rejected')


console.log('\nTest 12: Invalid category mapping')

await assert.rejects(
  () => planJourney({
    origin,
    destination: 'Avalon Mall',
    expectedCategories: {
      99: 'entertainment.museum'
    }
  }),
  error => error.statusCode === 400
)

console.log('PASS: Invalid category mapping rejected')

console.log('\nPASS: SVC-003 Navigation Service Test')
}

runTests().catch(error => {
  console.error('\nSVC-003 FAILED:', error.message)
  process.exitCode = 1
})