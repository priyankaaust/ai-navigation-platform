# Mapping Provider Validation

## 1. Purpose

External mapping providers are tested independently before integration into the backend and AI orchestration layer. This approach isolates authentication, connectivity, data quality and provider-specific issues.

## 2. Geoapify Geocoding API

**Test ID:** GEO-001  
**Test date:** December 18, 2026  
**Test type:** Manual API smoke test  
**Execution environment:** Ubuntu WSL, Node.js  
**Integration stage:** Before backend service implementation

### Test Input

Avalon Mall, St. John's, Newfoundland, Canada

### Expected Result

- HTTP status 200.
- At least one relevant geographic candidate.
- Valid latitude and longitude values.
- No API credential exposure in terminal output.

### Actual Result

- HTTP status: 200.
- Number of candidates: 3.
- First candidate: Avalon Mall, MacPherson Avenue, St. John's, NL A1B 2B8, Canada.
- Latitude: 47.5613565.
- Longitude: -52.7539426.

### Test Status

PASS — API connectivity, authentication and basic geocoding.

### Observations

The provider returned multiple geographic candidates. This demonstrates the importance of candidate validation and ambiguity resolution rather than automatically accepting every search result.

### Evidence

See `evidence/GEO-001-geocoding-success.png`.

### Limitations

This test verifies basic connectivity and geocoding for one destination. It does not establish comprehensive geographic coverage, coordinate accuracy or production reliability.

## 3. openrouteservice Routing API

**Test ID:** ORS-001  
**Test date:** December 19, 2026  
**Test type:** Automated provider smoke test  
**Execution environment:** Ubuntu WSL, Node.js  
**Integration stage:** Before backend routing service implementation  
**Test script:** `backend/scripts/test-routing.js`

### Test Objective

Verify that openrouteservice can calculate a driving route using geographic coordinates retrieved dynamically from Geoapify.

### Test Input

- Origin: Memorial University, St. John's, NL, Canada.
- Destination: Avalon Mall, St. John's, NL, Canada.
- Routing profile: driving-car.
- Response format: GeoJSON.
- Request timeout: 10 seconds per API request.

### Expected Results

- Successful geocoding of both locations.
- HTTP status 200 from the routing provider.
- Positive travel distance.
- Positive estimated travel duration.
- Valid LineString route geometry.
- No API credentials exposed in terminal output.

### Actual Results

| Metric | Actual Result |
| --- | --- |
| Origin | Memorial University, 1 Arctic Avenue, St. John's |
| Destination | Avalon Mall, MacPherson Avenue, St. John's |
| HTTP status | 200 |
| Distance | 2293.3 meters |
| Distance in kilometers | 2.29 km |
| Duration | 256.4 seconds |
| Duration in minutes | 4.27 minutes |
| Geometry points | 48 |
| Test status | PASS |

### Observations

The test successfully demonstrates API chaining between Geoapify and openrouteservice. Geographic coordinates retrieved from the geocoding provider were submitted to the routing provider without hardcoded location coordinates.

The routing provider returned valid route geometry, travel distance and estimated driving duration.

### Reproduction

From the backend directory, execute:

```bash
node scripts/test-routing.js
```

Valid Geoapify and openrouteservice API credentials must be configured in the local environment.

### Evidence

See `evidence/ORS-001-routing-success.png`.

### Limitations

This test validates basic routing functionality between two public locations in St. John's. It does not establish comprehensive geographic coverage, multi-stop routing capability, predictive ETA accuracy or live traffic awareness.

The returned duration represents a provider-generated estimate rather than a measured journey duration.

The test selects the first geocoding candidate. Production-quality ambiguity resolution requires additional validation and user clarification.