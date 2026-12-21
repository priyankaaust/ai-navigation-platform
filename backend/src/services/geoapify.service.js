import 'dotenv/config'

import {
  fetchProviderJson,
  ProviderError
} from '../utils/provider-client.js'

import {
  isValidCoordinate,
  deduplicateCandidates
} from '../utils/geo-utils.js'

const BASE_URL = 'https://api.geoapify.com'

export const PLACE_CATEGORIES = Object.freeze({
  gas: 'service.vehicle.fuel',
  coffee: 'catering.cafe',
  pharmacy: 'healthcare.pharmacy',
  restaurant: 'catering.restaurant',
  supermarket: 'commercial.supermarket',
  parking: 'parking'
})

function getApiKey() {
  const apiKey = process.env.GEOAPIFY_API_KEY

  if (!apiKey) {
    throw new ProviderError(
      'Geocoding provider is not configured',
      503
    )
  }

  return apiKey
}

// Convert provider-specific data into our own format
function normalizePlace(feature) {
  const properties = feature?.properties

  if (!properties) {
    return null
  }

  if (
    !isValidCoordinate(
      properties.lat,
      properties.lon
    )
  ) {
    return null
  }

  if (!properties.place_id || !properties.formatted) {
    return null
  }

  
return {
  placeId: properties.place_id,
  name: properties.name || null,
  address: properties.formatted,
  latitude: properties.lat,
  longitude: properties.lon,

  distanceMeters:
    properties.distance ?? null,

  confidence:
    properties.rank?.confidence ?? null,

  // Entity classification across provider endpoints
category: properties.category ?? null,

categories: Array.isArray(properties.categories)
  ? properties.categories
  : properties.category
    ? [properties.category]
    : [],

resultType: properties.result_type ?? null,

  // Provider ranking information
  importance: properties.rank?.importance ?? null,
  popularity: properties.rank?.popularity ?? null,
  matchType: properties.rank?.match_type ?? null,

  // Structured address information
  street: properties.street ?? null,
  houseNumber: properties.housenumber ?? null,
  city: properties.city ?? null,
  postcode: properties.postcode ?? null,
  countryCode: properties.country_code ?? null,

  provider: 'geoapify'
}
}


// Resolve an address or place name
export async function geocodePlace(
  query,
  limit = 5,
  origin = null
){
  if (
    typeof query !== 'string' ||
    !query.trim() ||
    query.length > 300
  ) {
    throw new ProviderError(
      'Invalid location query',
      400
    )
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    throw new ProviderError('Invalid result limit', 400)
  }

  const url = new URL(
    '/v1/geocode/search',
    BASE_URL
  )

  url.searchParams.set('text', query.trim())
  url.searchParams.set('limit', String(limit))
  url.searchParams.set('apiKey', getApiKey())

  // Prioritize results near the user's current location
if (origin !== null) {
  if (
    !isValidCoordinate(
      origin.latitude,
      origin.longitude
    )
  ) {
    throw new ProviderError(
      'Invalid geocoding origin coordinates',
      400
    )
  }

  url.searchParams.set(
    'bias',
    `proximity:${origin.longitude},${origin.latitude}`
  )
}
//console.log('DEBUG Query:', query)
//console.log('DEBUG Origin:', origin)
//console.log('DEBUG Bias:', url.searchParams.get('bias'))

  const data = await fetchProviderJson(url)

  

  if (!Array.isArray(data?.features)) {
    throw new ProviderError(
      'Invalid geocoding response'
    )
  }

  const places = data.features
    .map(normalizePlace)
    .filter(Boolean)

  return deduplicateCandidates(places)
}

// Search for nearby places by category
export async function searchNearbyPlaces({
  category,
  latitude,
  longitude,
  radius = 3000,
  limit = 5
}) {
  if (!Object.hasOwn(PLACE_CATEGORIES, category)) {
    throw new ProviderError(
      'Unsupported place category',
      400
    )
  }

  if (!isValidCoordinate(latitude, longitude)) {
    throw new ProviderError(
      'Invalid geographic coordinates',
      400
    )
  }

  if (
    !Number.isFinite(radius) ||
    radius < 100 ||
    radius > 10000
  ) {
    throw new ProviderError(
      'Search radius must be between 100 and 10000 meters',
      400
    )
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
    throw new ProviderError('Invalid result limit', 400)
  }

  const url = new URL('/v2/places', BASE_URL)

  url.searchParams.set(
    'categories',
    PLACE_CATEGORIES[category]
  )

  url.searchParams.set(
    'filter',
    `circle:${longitude},${latitude},${radius}`
  )

  url.searchParams.set(
    'bias',
    `proximity:${longitude},${latitude}`
  )

  url.searchParams.set('limit', String(limit))
  url.searchParams.set('apiKey', getApiKey())

  const data = await fetchProviderJson(url)

  if (!Array.isArray(data?.features)) {
    throw new ProviderError(
      'Invalid nearby place response'
    )
  }

  const places = data.features
    .map(normalizePlace)
    .filter(Boolean)

  return deduplicateCandidates(places)
}