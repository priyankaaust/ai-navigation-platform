import assert from 'node:assert/strict'

import {
  geocodePlace,
  searchNearbyPlaces
} from '../src/services/geoapify.service.js'

// Test 1: Geocoding service
const candidates = await geocodePlace(
  "Avalon Mall, St. John's, NL, Canada"
)

assert.ok(candidates.length > 0)

const mall = candidates.find(place =>
  place.address.toLowerCase().includes('avalon mall')
)

assert.ok(mall, 'Avalon Mall was not found')

console.log('Geocoding results:')
console.table(candidates)

// Test 2: Nearby place service
const coffeeShops = await searchNearbyPlaces({
  category: 'coffee',
  latitude: mall.latitude,
  longitude: mall.longitude,
  radius: 3000,
  limit: 5
})

assert.ok(coffeeShops.length > 0)

console.log('Nearby coffee shops:')
console.table(coffeeShops)

// Test 3: Reject unsupported categories
await assert.rejects(
  () => searchNearbyPlaces({
    category: 'invalid-category',
    latitude: mall.latitude,
    longitude: mall.longitude
  }),
  { statusCode: 400 }
)

console.log('PASS: Unsupported category rejected')

// Test 4: Reject invalid coordinates
await assert.rejects(
  () => searchNearbyPlaces({
    category: 'coffee',
    latitude: 999,
    longitude: mall.longitude
  }),
  { statusCode: 400 }
)

console.log('PASS: Invalid coordinates rejected')

console.log('PASS: SVC-001 Geoapify service test')