import 'dotenv/config'
import assert from 'node:assert/strict'

const geoapifyKey = process.env.GEOAPIFY_API_KEY
const orsKey = process.env.ORS_API_KEY

assert.ok(geoapifyKey, 'Geoapify API key is missing')
assert.ok(orsKey, 'ORS API key is missing')

// Resolve a location using Geoapify
async function geocode(name) {
  const url = new URL(
    'https://api.geoapify.com/v1/geocode/search'
  )

  url.searchParams.set(
    'text',
    `${name}, St. John's, NL, Canada`
  )

  url.searchParams.set('apiKey', geoapifyKey)
  url.searchParams.set('filter', 'countrycode:ca')
  url.searchParams.set('limit', '5')

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000)
  }).catch(() => {
    throw new Error('Geocoding request failed')
  })

  assert.equal(response.status, 200)

  const data = await response.json()

  const place = data.features
    ?.map(feature => feature.properties)
    .find(candidate =>
      candidate.formatted?.toLowerCase()
        .includes(name.toLowerCase()) &&
      candidate.formatted?.includes("St. John's")
    )

  assert.ok(place, `Location not found: ${name}`)

  assert.ok(Number.isFinite(place.lon))
  assert.ok(Number.isFinite(place.lat))
  assert.ok(Math.abs(place.lon) <= 180)
  assert.ok(Math.abs(place.lat) <= 90)

  console.log('Resolved:', place.formatted)

  return [place.lon, place.lat]
}

// Define the ordered journey
const locations = [
  'Memorial University',
  'The Rooms',
  'Bannerman Park',
  'Avalon Mall'
]

const coordinates = []

// Resolve each location sequentially
for (const location of locations) {
  coordinates.push(await geocode(location))
}

// Request a multi-stop driving route
const response = await fetch(
  'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson',
  {
    method: 'POST',
    headers: {
      Authorization: orsKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      coordinates,
      instructions: true
    }),
    signal: AbortSignal.timeout(10000)
  }
).catch(() => {
  throw new Error('Multi-stop routing request failed')
})

console.log('HTTP Status:', response.status)

assert.equal(response.status, 200)

const data = await response.json()
const route = data.features?.[0]

assert.ok(route, 'No route returned')

const summary = route.properties?.summary
const segments = route.properties?.segments

// Validate route summary
assert.ok(Number.isFinite(summary?.distance))
assert.ok(Number.isFinite(summary?.duration))
assert.ok(summary.distance > 0)
assert.ok(summary.duration > 0)

// Validate all journey segments
assert.ok(Array.isArray(segments))
assert.equal(segments.length, locations.length - 1)

// Validate geometry
assert.equal(route.geometry?.type, 'LineString')
assert.ok(route.geometry.coordinates.length > 1)

// Display individual journey segments
const results = segments.map((segment, index) => ({
  from: locations[index],
  to: locations[index + 1],
  distance_km: (segment.distance / 1000).toFixed(2),
  duration_min: (segment.duration / 60).toFixed(2)
}))

console.table(results)

// Display complete journey summary
console.table({
  total_locations: locations.length,
  intermediate_stops: locations.length - 2,
  total_segments: segments.length,
  total_distance_km:
    (summary.distance / 1000).toFixed(2),
  total_duration_min:
    (summary.duration / 60).toFixed(2),
  geometry_points:
    route.geometry.coordinates.length
})

console.log('PASS: ORS-002 Multi-stop routing test')