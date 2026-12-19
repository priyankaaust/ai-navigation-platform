import 'dotenv/config'
import assert from 'node:assert/strict'

const apiKey = process.env.GEOAPIFY_API_KEY

assert.ok(apiKey, 'Geoapify API key is missing')

const url = new URL(
  'https://api.geoapify.com/v1/geocode/search'
)

url.searchParams.set(
  'text',
  "Avalon Mall, St. John's, Newfoundland, Canada"
)

url.searchParams.set('apiKey', apiKey)
url.searchParams.set('limit', '3')

const response = await fetch(url, {
  signal: AbortSignal.timeout(10000)
}).catch(() => {
  throw new Error('Geocoding request failed or timed out')
})

console.log('HTTP Status:', response.status)

assert.equal(response.status, 200)

const data = await response.json()

assert.ok(
  Array.isArray(data.features) &&
  data.features.length > 0,
  'No geographic candidates returned'
)

const results = data.features.map(feature => ({
  address: feature.properties.formatted,
  latitude: feature.properties.lat,
  longitude: feature.properties.lon
}))

for (const result of results) {
  assert.ok(Number.isFinite(result.latitude))
  assert.ok(Number.isFinite(result.longitude))
  assert.ok(Math.abs(result.latitude) <= 90)
  assert.ok(Math.abs(result.longitude) <= 180)
}

assert.ok(
  results.some(result =>
    /Avalon Mall/i.test(result.address)
  ),
  'Expected destination was not found'
)

console.table(results)

console.log('PASS: GEO-001 Geocoding smoke test')