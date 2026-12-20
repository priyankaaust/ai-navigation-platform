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

## 6. Geoapify Service Adapter Validation

**Test ID:** SVC-001  
**Test date:** December 19, 2026  
**Test type:** Service integration and input validation  
**Test script:** `backend/scripts/test-geoapify-service.js`

### Objective

Validate the reusable Geoapify service adapter, including geocoding, nearby place discovery, response normalization, candidate deduplication and input validation.

### Test Results

| Test Case | Actual Result | Status |
| --- | --- | --- |
| Geocoding | Two normalized candidates | PASS |
| Destination resolution | Avalon Mall identified | PASS |
| Nearby place search | Four coffee shop candidates | PASS |
| Unsupported category | Rejected with status code 400 | PASS |
| Invalid coordinates | Rejected with status code 400 | PASS |

### Geocoding Confidence and Ambiguity Analysis

**Search query:** Avalon Mall, St. John's, NL, Canada

| Candidate | Confidence | Interpretation |
| --- | --- | --- |
| Avalon Mall | 1.00 | Strong destination match |
| St. John's | 0.25 | Broader geographic match |

The provider returned both a specific destination and a broader geographic candidate. The second candidate likely resulted from the city name included in the search query.

Geoapify confidence scores range from 0 to 1 and represent matching confidence rather than a guaranteed probability of correctness.

This observation demonstrates why the application should evaluate candidates rather than blindly select the first result.

### Candidate Deduplication

The previous standalone nearby place-search test returned five coffee shop candidates. The reusable service returned four candidates.

The suspected duplicate Tim Hortons record at 90 Thorburn Road was absent from the new results.

The observed reduction is consistent with the implemented deduplication heuristic. However, dedicated deterministic unit testing is required to confirm its effectiveness.

### Engineering Decisions

- Centralized external HTTP requests through a reusable provider client.
- Normalized provider-specific responses into a consistent internal format.
- Implemented category allowlisting.
- Validated geographic coordinates before external API calls.
- Implemented candidate deduplication using place IDs, normalized names, addresses and a 25-meter proximity threshold.
- Extracted provider confidence scores for future ambiguity resolution.

### Assessment Requirement Traceability

**Section 2, Page 1 — Mandatory baseline requirements:**

- Natural-language destination and waypoint understanding, with targeted clarification questions.
- Geocoding and place resolution using an approved maps/places provider; never fabricate a place.

**Section 4, Page 4 — Architecture requirements:**

- Keep provider-specific mapping logic behind an adapter.

**Section 5, Page 4 — Acceptance scenario:**

- Ambiguous request: The system asks which mall or presents verified candidates rather than guessing.

### Planned Ambiguity Resolution

Implement deterministic candidate evaluation using:

- Provider confidence scores.
- Destination name matching.
- Address matching.
- Comparison of competing candidates.
- Targeted user clarification when necessary.

Confidence thresholds will be configurable prototype decision rules rather than provider-guaranteed accuracy measurements.

### Current Limitations

- Automated ambiguity resolution remains pending.
- Dedicated deduplication unit tests remain pending.
- Provider timeout and failure scenarios require additional testing.
- The service is not yet exposed through REST endpoints.

### Overall Test Result

**PASS**

### Reproduction

From the backend directory, execute:

`node scripts/test-geoapify-service.js`

### Evidence

`evidence/SVC-001-geoapify-service-success.png`


## SVC-002: Reusable OpenRouteService Routing Service

**Date:** December 20, 2026
**Status:** PASS
**Provider:** OpenRouteService (HeiGIT)

### Objective

Validate the reusable routing adapter for single-destination
and multi-stop journeys, including defensive input validation,
response normalization, and provider error handling.

### Implementation

- backend/src/services/routing.service.js
- backend/src/utils/provider-client.js
- backend/src/utils/geo-utils.js
- backend/scripts/test-routing-service.js

### Test Results

| Test | Expected Result | Actual Result |
|---|---|---|
| Single-destination route | Valid route and one segment | PASS |
| Multi-stop route | Valid route and multiple segments | PASS |
| Invalid coordinates | Rejected with status 400 | PASS |
| Insufficient waypoints | Rejected with status 400 | PASS |
| Unsupported profile | Rejected with status 400 | PASS |
| Excessive waypoints | Rejected with status 400 | PASS |

**Total:** 6/6 tests passed.

### Issues Encountered and Resolved

#### Issue 1: HTTP 410

The initial reusable adapter used a different base URL
from the previously validated provider scripts.

Resolution:
Updated the base URL to:
https://api.heigit.org/openrouteservice

#### Issue 2: Missing Route Segments

The provider returned valid route geometry and summary
metrics, but the segments property was undefined when
instructions were disabled.

Resolution:
Enabled instructions in the routing request.

The existing response validation was retained.

### Engineering Decisions

- Centralized provider communication in a reusable adapter.
- Reused the shared HTTP client and coordinate utilities.
- Validated inputs before making external API requests.
- Restricted routing profiles using an allowlist.
- Limited routes to a maximum of 10 locations.
- Preserved standard GeoJSON coordinate ordering.
- Normalized route distances and durations.
- Retained individual route segment information.
- Removed temporary raw response debugging logs.

### Known Limitations

- Route order is preserved rather than optimized.
- Duration estimates are provider-generated and are not
  guaranteed live-traffic predictions.
- Cycling and walking profiles require additional testing.
- Provider outage and malformed response scenarios require
  dedicated automated tests.
- Bounded retry handling remains to be implemented.

### Evidence

evidence/SVC-002-routing-service-success.png

### Assessment Traceability

- Verified route computation
- Multi-stop navigation
- Distance and duration estimation
- Deterministic backend validation
- External provider integration
- Defensive programming
- Foundation for agentic trip planning
- Foundation for constraint-aware route planning


### Issues Encountered, Root Cause Analysis and Resolution

#### Issue 1: HTTP 410 - Incorrect Provider Endpoint

**Observed Behaviour:**

The reusable routing service failed during its first
single-destination routing test with the following error:

SVC-002 FAILED: Mapping provider returned HTTP 410

**Investigation:**

- Verified that the JavaScript syntax check passed.
- Re-executed the previously successful ORS-001 and
  ORS-002 provider validation scripts.
- Both original scripts returned HTTP 200.
- Confirmed that the API key and working provider
  endpoint remained operational.
- Compared the original working request with the
  reusable routing service.

**Root Cause:**

The reusable routing service used a different base URL
from the previously validated implementation.

Incorrect endpoint:
https://api.openrouteservice.org

Previously validated endpoint:
https://api.heigit.org/openrouteservice

**Resolution:**

Updated the BASE_URL constant in routing.service.js
to use the previously validated HeiGIT endpoint.

Only the base URL was changed during this debugging
step to isolate the cause of the failure.

**Result:**

The provider successfully returned a GeoJSON
FeatureCollection containing route geometry and
summary information.


#### Issue 2: Missing Route Segments

**Observed Behaviour:**

After correcting the endpoint, the provider returned
a successful response, but the routing service
failed during response normalization.

Error:
Invalid routing provider response from data

**Investigation:**

Added temporary diagnostic logging to inspect
the required response properties.

Actual diagnostic output:

- Distance: 3079.3 meters
- Duration: 389.1 seconds
- Geometry type: LineString
- Geometry points: 78
- Expected segments: 1
- Actual segments: undefined

The route summary and geometry were valid, but the
segments property was missing.

Compared the request configuration against the
previously successful multi-stop routing script.

**Root Cause:**

The reusable routing service requested:

instructions: false

The previously validated implementation requested:

instructions: true

Disabling instructions caused the provider to omit
the route segments required by the normalization
function in the observed response.

**Resolution:**

Changed the routing request configuration to:

instructions: true

Retained all existing response validation conditions
to prevent incomplete routing data from being accepted.

Temporary diagnostic logs should be removed to avoid
unnecessary exposure of location information.


#### Final Regression Validation

After applying both corrections, the complete
SVC-002 test script was executed together.

Results:

1. Single-destination routing: PASS
2. Multi-stop routing: PASS
3. Invalid coordinates rejected: PASS
4. Insufficient waypoints rejected: PASS
5. Unsupported routing profile rejected: PASS
6. Excessive waypoints rejected: PASS

Total: 6/6 tests passed.

Final status: PASS


#### Engineering Lessons Learned

- Establish a known-good baseline before refactoring.
- Compare working and failing implementations.
- Isolate variables by changing one parameter at a time.
- Successful HTTP responses do not guarantee valid
  application-level data.
- Validate external provider response contracts.
- Preserve defensive validation rather than weakening
  it to accommodate incomplete responses.
- Execute the complete regression test suite after
  resolving implementation defects.
- Avoid exposing sensitive location data in logs.


#### Assessment Relevance

This debugging process demonstrates:

- Independent problem-solving
- External API integration
- Root cause analysis
- Defensive programming
- Response contract validation
- Regression testing
- Reliability and graceful error handling
- Evidence-based engineering decisions