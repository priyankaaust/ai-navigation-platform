export function isValidCoordinate(latitude, longitude) {
    return (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    )
  }
  
  export function normalizeText(value) {
    return String(value ?? '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ')
  }
  
  export function distanceBetweenMeters(pointA, pointB) {
    const earthRadius = 6371000
  
    const toRadians = degrees =>
      degrees * Math.PI / 180
  
    const lat1 = toRadians(pointA.latitude)
    const lat2 = toRadians(pointB.latitude)
  
    const deltaLat = lat2 - lat1
  
    const deltaLon = toRadians(
      pointB.longitude - pointA.longitude
    )
  
    const a =
      Math.sin(deltaLat / 2) ** 2 +
      Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLon / 2) ** 2
  
    const safeA = Math.min(1, Math.max(0, a))
  
    return (
      2 * earthRadius *
      Math.atan2(
        Math.sqrt(safeA),
        Math.sqrt(1 - safeA)
      )
    )
  }
  
  export function deduplicateCandidates(places) {
    const unique = []
  
    for (const place of places) {
      const duplicate = unique.some(existing => {
        if (
          place.placeId &&
          existing.placeId === place.placeId
        ) {
          return true
        }
  
        const sameName =
          normalizeText(existing.name) ===
          normalizeText(place.name)
  
        const sameAddress =
          normalizeText(existing.address) ===
          normalizeText(place.address)
  
        const nearby =
          distanceBetweenMeters(existing, place) <= 25
  
        return (
          Boolean(place.name && place.address) &&
          sameName &&
          sameAddress &&
          nearby
        )
      })
  
      if (!duplicate) {
        unique.push(place)
      }
    }
  
    return unique
  }