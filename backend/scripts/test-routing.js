import 'dotenv/config'
import assert from 'node:assert/strict'

const geoapifyKey = process.env.GEOAPIFY_API_KEY
const orsKey = process.env.ORS_API_KEY

assert.ok(geoapifyKey, 'Geoapify API key is missing')
assert.ok(orsKey, 'ORS API key is missing')

// Step 1: Resolve addresses into coordinates
async function geocode(address) {
  const url = new URL(
    'https://api.geoapify.com/v1/geocode/search'
  )

  url.searchParams.set('text', address)
  url.searchParams.set('apiKey', geoapifyKey)
  url.searchParams.set('limit', '1')

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000)
  }).catch(() => {
    throw new Error('Geocoding request failed')
  })

  assert.equal(response.status, 200)

  const data = await response.json()
  const place = data.features?.[0]?.properties

  assert.ok(place, 'Location not found')
  assert.ok(Number.isFinite(place.lon))
  assert.ok(Number.isFinite(place.lat))
  assert.ok(Math.abs(place.lon) <= 180)
  assert.ok(Math.abs(place.lat) <= 90)

  console.log('Resolved:', place.formatted)

  return [place.lon, place.lat]
}

// Step 2: Define public test locations
const origin = await geocode(
  "Memorial University, St. John's, NL, Canada"
)

const destination = await geocode(
  "Avalon Mall, St. John's, NL, Canada"
)

// Step 3: Request a driving route
const response = await fetch(
  'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson',
  {
    method: 'POST',

    headers: {
      Authorization: orsKey,
      'Content-Type': 'application/json'
    },

    body: JSON.stringify({
      coordinates: [origin, destination]
    }),

    signal: AbortSignal.timeout(10000)
  }
).catch(() => {
  throw new Error('Routing request failed or timed out')
})

// Step 4: Validate the provider response
console.log('HTTP Status:', response.status)

assert.equal(response.status, 200)

const data = await response.json()
const route = data.features?.[0]

assert.ok(route, 'No route returned')

const summary = route.properties?.summary

assert.ok(Number.isFinite(summary?.distance))
assert.ok(Number.isFinite(summary?.duration))
assert.ok(summary.distance > 0)
assert.ok(summary.duration > 0)

assert.equal(route.geometry?.type, 'LineString')

assert.ok(
  Array.isArray(route.geometry.coordinates) &&
  route.geometry.coordinates.length > 1,
  'Invalid route geometry'
)

// Step 5: Display the routing results
console.table({
  distance_meters: summary.distance,

  distance_km:
    (summary.distance / 1000).toFixed(2),

  duration_seconds: summary.duration,

  duration_minutes:
    (summary.duration / 60).toFixed(2),

  geometry_points:
    route.geometry.coordinates.length
})

console.log('PASS: ORS-001 Routing smoke test')