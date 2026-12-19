import 'dotenv/config'
import assert from 'node:assert/strict'

const apiKey = process.env.GEOAPIFY_API_KEY

assert.ok(apiKey, 'Geoapify API key is missing')

// Public reference location
// Coordinates retrieved during GEO-001, Avalon mall
const origin = {
  latitude: 47.5613565,
  longitude: -52.7539426
}

const radius = 3000 // 3KM
const limit = 5

async function searchNearby(category) {
  const url = new URL(
    'https://api.geoapify.com/v2/places'
  )

  url.searchParams.set('categories', category)

  url.searchParams.set(
    'filter',
    `circle:${origin.longitude},${origin.latitude},${radius}`
  )

  url.searchParams.set(
    'bias',
    `proximity:${origin.longitude},${origin.latitude}`
  )

  url.searchParams.set('limit', String(limit))
  url.searchParams.set('apiKey', apiKey)

  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000)
  }).catch(() => {
    throw new Error('Nearby place search failed')
  })

  console.log('Category:', category)
  console.log('HTTP Status:', response.status)

  assert.equal(response.status, 200)

  const data = await response.json()

  assert.ok(
    Array.isArray(data.features),
    'Invalid provider response'
  )

  assert.ok(
    data.features.length > 0,
    `No places found for ${category}`
  )

  const results = data.features.map(feature => ({
    name: feature.properties.name || 'Unnamed place',
    address: feature.properties.formatted,
    latitude: feature.properties.lat,
    longitude: feature.properties.lon,
    distance_meters: feature.properties.distance,
    place_id: feature.properties.place_id
  }))

  for (const place of results) {
    assert.ok(Number.isFinite(place.latitude))
    assert.ok(Number.isFinite(place.longitude))
    assert.ok(Math.abs(place.latitude) <= 90)
    assert.ok(Math.abs(place.longitude) <= 180)
    assert.ok(place.place_id)
  }

  console.table(
    results.map(place => ({
      name: place.name,
      address: place.address,
      distance_meters: place.distance_meters
    }))
  )

  return results
}

// Test supported categories
const gasStations = await searchNearby(
  'service.vehicle.fuel'
)

const coffeeShops = await searchNearby(
  'catering.cafe'
)

const pharmacies = await searchNearby(
  'healthcare.pharmacy'
)

console.table({
  gas_stations: gasStations.length,
  coffee_shops: coffeeShops.length,
  pharmacies: pharmacies.length
})

console.log('PASS: GEO-002 Nearby place-search test')