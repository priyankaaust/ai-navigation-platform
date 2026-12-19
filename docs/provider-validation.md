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

## 4. Multi-Stop Routing Validation

**Test ID:** ORS-002  
**Test date:** December 19, 2026  
**Test type:** Automated provider integration test  
**Environment:** Ubuntu WSL, Node.js  
**Test script:** `backend/scripts/test-multi-stop.js`

### Objective

Verify that the routing provider supports multiple intermediate waypoints and returns individual route segments, aggregate distance, estimated driving duration and route geometry.

### Test Input

1. Memorial University — Origin
2. The Rooms — Intermediate stop
3. Bannerman Park — Intermediate stop
4. Avalon Mall — Destination

All geographic coordinates were retrieved dynamically from Geoapify.

### Expected and Actual Results

| Metric | Expected | Actual |
| --- | --- | --- |
| HTTP status | 200 | 200 |
| Total locations | 4 | 4 |
| Intermediate stops | 2 | 2 |
| Route segments | 3 | 3 |
| Distance | Positive value | 8.26 km |
| Driving duration | Positive value | 16.07 minutes |
| Geometry | Valid LineString | 258 points |
| Test status | PASS | PASS |

### Segment Results

| Origin | Destination | Distance | Duration |
| --- | --- | --- | --- |
| Memorial University | The Rooms | 2.98 km | 5.86 min |
| The Rooms | Bannerman Park | 0.92 km | 2.14 min |
| Bannerman Park | Avalon Mall | 4.35 km | 8.07 min |

### Observations

The provider successfully calculated a continuous driving route through four specified locations in sequential order.

The minor difference between the sum of displayed segment distances and the total distance is consistent with rounding.

This test demonstrates provider-level support for the mandatory multi-stop routing requirement.

### Limitations

- The route follows the supplied waypoint order.
- Stop-order optimization has not yet been implemented.
- Estimated driving duration excludes time spent at intermediate stops.
- No verified live traffic information is included.
- This test does not establish predictive ETA accuracy.
- Frontend route visualization remains pending.

### Reproduction

From the backend directory, execute:

`node scripts/test-multi-stop.js`

### Evidence

See `evidence/ORS-002-multi-stop-success.png`.

### Next Step

Validate category-based nearby place search, followed by reusable provider adapters and deterministic route optimization.

## 5. Nearby Place-Search Validation

**Test ID:** GEO-002  
**Test date:** December 19, 2026  
**Test type:** Automated provider smoke test  
**Environment:** Ubuntu WSL, Node.js  
**Test script:** `backend/scripts/test-nearby-places.js`

### Objective

Verify that Geoapify can dynamically discover geographic candidates based on predefined place categories and a specified search radius.

### Test Configuration

- Reference location: Avalon Mall, St. John's, NL.
- Coordinates: Retrieved during GEO-001.
- Search radius: 3,000 meters.
- Maximum results: Five per category.
- Request timeout: 10 seconds.

### Expected and Actual Results

| Category | Expected HTTP Status | Actual HTTP Status | Candidates | Result |
| --- | --- | --- | --- | --- |
| Gas stations | 200 | 200 | 5 | PASS |
| Coffee shops | 200 | 200 | 5 | PASS |
| Pharmacies | 200 | 200 | 5 | PASS |

**Overall test status:** PASS

### Closest Candidates

| Category | Business | Distance |
| --- | --- | --- |
| Gas station | Irving | 247 m |
| Coffee shop | Tim Hortons | 170 m |
| Pharmacy | Lawtons Drugs | 145 m |

### Engineering Observations

- All three supported categories returned geographic candidates.
- The provider returned valid coordinates and place identifiers, as verified by automated assertions.
- Category-based discovery reduces reliance on AI-generated geographic information.
- Two Tim Hortons records were returned at the same address with slightly different distances, indicating a potential duplicate record.
- Candidate deduplication should be considered during backend implementation.
- Geographic proximity does not necessarily represent minimum driving detour.

### Limitations

- Business opening hours and operational status were not verified.
- Provider data may contain incomplete, outdated or duplicate records.
- The test does not evaluate route suitability.
- The search uses a fixed public reference location.
- Results are limited to five candidates per category.
- Empty-result and provider-failure scenarios remain to be tested.

### Evidence

See `evidence/GEO-002-nearby-places-success.png`.

### Reproduction

From the backend directory, execute:

`node scripts/test-nearby-places.js`