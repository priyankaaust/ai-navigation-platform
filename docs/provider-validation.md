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


## SVC-003: Navigation Orchestration Service

### 1. Objective

Implement and validate a reusable navigation orchestration service
that integrates geocoding, location resolution, ambiguity handling,
user confirmation, and multi-stop route computation.

### 2. Implementation Files

- `backend/src/services/navigation.service.js`
- `backend/src/services/geoapify.service.js`
- `backend/src/services/routing.service.js`
- `backend/scripts/test-navigation-service.js`

### 3. Implemented Functionality

- Resolve named locations using verified geocoding results.
- Apply geographic proximity bias using origin coordinates.
- Detect ambiguous location names.
- Resolve locations using expected entity categories.
- Support explicit candidate confirmation using provider place IDs.
- Preserve the requested waypoint order.
- Compute single-destination and multi-stop journeys.
- Return structured clarification responses.
- Validate origin, destination, waypoints, routing profiles,
  and location constraint mappings.
- Reject invalid confirmed location identifiers.

### 4. Debugging Discoveries and Resolutions

#### Issue 1: Geographic Ambiguity

**Problem:**

Searching for "The Rooms" initially returned multiple exact-name
matches from different geographical locations, including
St. John's, Canada, and Slovakia.

Multiple candidates had a confidence score of 1.0.

**Root Cause:**

The geocoding request did not provide sufficient geographical
context to prioritize locations near the journey origin.

**Resolution:**

Extended the Geoapify geocoding service to accept optional
origin coordinates and apply proximity bias.

    bias=proximity:longitude,latitude

The navigation service now passes origin coordinates to the
geocoding service during journey planning.

**Result:**

The observed search results were narrowed to two relevant
local candidates in St. John's.

**Limitation:**

Proximity bias influences search ranking but does not enforce
a strict geographical boundary.

#### Issue 2: Semantic Ambiguity — The Rooms

**Problem:**

After resolving geographic ambiguity, Geoapify continued
to return two exact-name matches for "The Rooms".

| Property | Candidate 1 | Candidate 2 |
|---|---|---|
| Name | The Rooms | The Rooms |
| Entity category | entertainment.museum | public_transport.bus |
| Confidence | 1.0 | 1.0 |
| Importance | 0.34533156 | 0.00006436 |
| Entity type | Museum | Bus stop |

**Root Cause:**

The candidates represented different real-world entities
sharing the same name.

Both candidates had maximum provider confidence scores.
Therefore, confidence alone could not determine user intent.

**Investigation:**

- Inspected raw Geoapify response metadata.
- Compared coordinates, addresses, categories, and ranking data.
- Identified different entity categories.
- Observed that the candidates were approximately 50 metres apart.
- Determined that they should not be treated as duplicate records.

**Resolution:**

Implemented category-aware location resolution using an
optional expectedCategory parameter.

The resolver filters candidates by exact category or
hierarchical category prefix before evaluating exact-name
matches.

Example:

    expectedCategory: 'entertainment.museum'

The museum is resolved when this category is explicitly supplied.

Without sufficient category information or user confirmation,
the service returns clarification_required.

**Design Decision:**

Do not automatically select the candidate with the highest
importance, confidence, or geographical proximity.

These provider attributes do not independently establish
the user's intended destination.

#### Issue 3: Semantic Ambiguity — Bannerman Park

**Problem:**

After successfully resolving The Rooms as a museum,
the multi-stop journey encountered another ambiguous location:
Bannerman Park.

| Property | Candidate 1 | Candidate 2 |
|---|---|---|
| Name | Bannerman Park | Bannerman Park |
| Entity category | leisure.park | public_transport.bus |
| Confidence | 1.0 | 1.0 |
| Importance | 0.29541860 | 0.00006436 |
| Entity type | Public park | Bus stop |

**Resolution:**

Reused the existing category-aware resolution mechanism.

The multi-stop test supplied the following category constraints:

    expectedCategories: {
      0: 'entertainment.museum',
      1: 'leisure.park'
    }

Location indexes correspond to the ordered collection of
intermediate waypoints followed by the final destination.

No location-specific conditions or hardcoded place identifiers
were required inside the navigation service.

**Result:**

Both intermediate waypoints were successfully resolved,
and the complete multi-stop route was computed.

This demonstrated that the category-aware resolution
mechanism is reusable across different location types.

#### Issue 4: Inconsistent Provider Response Structures

**Problem:**

Geoapify geocoding and nearby-place search endpoints expose
category information using different response structures.

Geocoding responses may contain a singular category field,
while nearby-place responses may contain a categories array.

**Resolution:**

Extended the shared provider normalization mechanism
to expose a consistent internal location structure.

Additional normalized metadata includes:

- category
- categories
- resultType
- importance
- popularity
- matchType
- street
- houseNumber
- city
- postcode
- countryCode

Unavailable optional metadata is represented using null
values or empty arrays where appropriate.

**Result:**

The navigation service can use normalized category information
without depending directly on endpoint-specific response formats.

SVC-001 regression tests were successfully executed following
the normalization changes.

#### Issue 5: Asynchronous Test Execution Order

**Problem:**

The additional regression tests executed concurrently with
the original integration tests, producing interleaved
terminal output.

**Root Cause:**

Tests 1–6 were implemented inside the asynchronous runTests()
function, while Tests 7–12 were initially placed outside it.

Calling runTests().catch() did not block subsequent
module-level execution.

**Resolution:**

Move all twelve tests into the same asynchronous runTests()
function, await each asynchronous operation, and place the
final success message after the last test.

Use a centralized error handler to report failures and
set a non-zero process exit code.

**Expected Result:**

Predictable sequential execution, consistent error handling,
and a final success message only after all tests complete.

This was a test-runner structure issue rather than a
navigation service implementation defect.

### 5. Integration Test Results

| Test ID | Test Scenario | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| SVC-003-T01 | Known location resolution | Avalon Mall resolved | Location resolved | PASS |
| SVC-003-T02 | Single-destination journey | Valid route returned | 3.08 km, 6.49 min | PASS |
| SVC-003-T03 | Multi-stop journey | Two waypoints and three segments | 7.72 km, 15.46 min | PASS |
| SVC-003-T04 | Ambiguous destination | Clarification required | Clarification returned | PASS |
| SVC-003-T05 | Invalid origin coordinates | HTTP-style error 400 | Input rejected | PASS |
| SVC-003-T06 | Missing destination | HTTP-style error 400 | Input rejected | PASS |
| SVC-003-T07 | Same name, different categories | Ambiguity detected | Museum and bus stop returned | PASS |
| SVC-003-T08 | Museum category resolution | Museum resolved | Correct category returned | PASS |
| SVC-003-T09 | Bus stop category resolution | Bus stop resolved | Correct category returned | PASS |
| SVC-003-T10 | Valid confirmed place ID | Selected candidate resolved | Correct place ID returned | PASS |
| SVC-003-T11 | Invalid confirmed place ID | HTTP-style error 400 | Invalid ID rejected | PASS |
| SVC-003-T12 | Invalid category mapping | HTTP-style error 400 | Invalid index rejected | PASS |

**Total Tests:** 12

**Passed:** 12

**Failed:** 0

**Observed Pass Rate:** 100%

### 6. Verified Multi-Stop Journey

Journey sequence:

    Current Location
        -> The Rooms (Museum)
        -> Bannerman Park (Public Park)
        -> Avalon Mall

| Segment | From | To | Distance (km) | Duration (min) |
|---|---|---|---:|---:|
| 1 | Current Location | The Rooms | 2.45 | 5.24 |
| 2 | The Rooms | Bannerman Park | 0.92 | 2.14 |
| 3 | Bannerman Park | Avalon Mall | 4.35 | 8.07 |

| Metric | Observed Value |
|---|---|
| Routing provider | OpenRouteService |
| Routing profile | driving-car |
| Total locations | 4 |
| Intermediate waypoints | 2 |
| Route segments | 3 |
| Total distance | 7.7217 km |
| Total estimated driving duration | 15.455 minutes |
| Geometry type | LineString |
| Geometry coordinate count | 247 |
| Journey status | success |

The observed route preserved the requested waypoint order.
All named locations were resolved using provider-returned
coordinates.

### 7. Architectural and Design Decisions

- Separation of concerns between provider adapters and
  navigation orchestration.
- Consistent provider response normalization.
- Geographic context-aware geocoding.
- Semantic category-aware entity resolution.
- Human-in-the-loop candidate confirmation.
- Conservative ambiguity handling.
- Fail-fast input validation.
- Reusable, location-independent resolution logic.
- Sequential asynchronous integration testing.
- Centralized error handling.

The navigation service does not fabricate coordinates,
distances, or estimated journey durations.

### 8. Known Limitations

- Geographic proximity bias does not guarantee geographical
  containment.
- Provider confidence scores are not guaranteed probabilities
  of matching user intent.
- The confidence threshold of 0.9 is an application-level
  heuristic rather than a provider-guaranteed accuracy threshold.
- Category filtering operates on returned geocoding candidates
  and may miss relevant entities outside the result limit.
- Exact-name matching may require further improvement for
  full-address queries and alternative location names.
- Provider data and rankings may change over time.
- Current integration tests depend on live external services.
- Confirmed place IDs are validated against fresh provider
  candidates; complete session-bound confirmation remains pending.
- Full journey-level confirmation has not yet been independently
  tested.
- Journey routing preserves the requested order rather than
  optimizing waypoint order.
- Estimated journey duration excludes stop activities and
  has not been verified against live traffic.
- Natural-language category extraction and AI-driven
  clarification remain pending.
- Provider outage and timeout recovery require additional testing.

### 9. Evidence

Test execution command:

    cd backend
    node scripts/test-navigation-service.js

Planned evidence screenshot:

    docs/evidence/SVC-003-navigation-service-success.png

### 10. Conclusion

The navigation orchestration service successfully demonstrated
verified location resolution, geographic disambiguation,
category-aware entity resolution, candidate confirmation,
multi-stop routing, and input validation.

All twelve integration test scenarios passed in the observed
execution.

The service provides a reusable foundation for REST API
integration and subsequent AI agentic planning.

**Functional Validation Status: PASS**

**Sequential Test Runner Revalidation: Pending confirmation**


## SVC-004 — Navigation REST API Integration

### Objective

Expose navigation services through validated REST API endpoints
using a modular Express controller-service architecture.

### Implementation

- Zod 4 request validation schemas.
- Reusable request validation middleware.
- Centralized error handling.
- Thin asynchronous navigation controllers.
- Modular Express Router.
- Integration with existing server security middleware.

### API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/navigation/resolve | Named location resolution |
| POST | /api/navigation/nearby | Nearby-place search |
| POST | /api/navigation/plan | Single and multi-stop planning |
| POST | /api/navigation/route | Coordinate-based routing |
| GET | /api/health | Backend and database health |

### Integration Test Results

| ID | Scenario | Expected HTTP | Result |
|---|---|---|---|
| API-001 | Named location resolution | 200 | PASS |
| API-002 | Nearby coffee shops | 200 | PASS |
| API-003 | Direct route computation | 200 | PASS |
| API-004 | Single-destination journey | 200 | PASS |
| API-005 | Multi-stop journey | 200 | PASS |
| API-006 | Ambiguous location | 200 | PASS |
| API-007 | Candidate confirmation | 200 | PASS |
| API-008 | Invalid candidate ID | 400 | PASS |
| API-009 | Unsupported category | 400 | PASS |
| API-010 | Invalid location index | 400 | PASS |
| API-011 | Unexpected request field | 400 | PASS |

### Additional Verification

- Schema validation and default assignment: PASS.
- Validation middleware: 2/2 tests passed.
- Centralized error handling: 7/7 simulated tests passed.
- Database health regression: PASS.
- Invalid coordinates: PASS.
- Malformed JSON handling: PASS.
- Unknown endpoint handling: PASS.

### Architectural Decisions

- Strict request schemas reject unexpected fields.
- Controllers consume validated request data only.
- Express 5 forwards rejected asynchronous promises.
- Clarification is represented as an application-level outcome.
- POST requests carry structured navigation payloads.
- Provider errors use consistent HTTP status and error codes.
- Unexpected internal errors return generic client messages.

### Limitations

- Live-provider results may change over time.
- Authentication and session-bound confirmation are pending.
- Coordinate validation does not establish real-world provenance.
- Actual provider outages have not yet been tested.
- AI orchestration and frontend integration are pending.

### Evidence

- Automated script: backend/scripts/test-navigation-api.js
- Screenshot: docs/evidence/SVC-004-navigation-api-success.png

### Final Status

PASS — Navigation REST API implementation and integration testing.


## AI-001 — Gemini Provider Validation

### Objective

Integrate a hosted AI model capable of structured travel intent
extraction while minimizing operational costs and response latency.

### Provider Configuration

- Provider: Google Gemini API
- SDK: @google/genai v3.12.0
- Selected model: gemini-3.1-flash-lite
- Temperature: 0
- Configured timeout: 10,000 milliseconds
- Output format: Schema-constrained JSON
- Authentication: Server-side API key
- Cost strategy: Free-tier usage

### Model Discovery

Successfully authenticated with the Gemini API and retrieved
the available Flash-family models.

Result: PASS.

### Issue 1 — Model Generation Failure

Initial model: gemini-2.5-flash-lite

Observed result:
- Error type: ApiError
- HTTP status: 404
- Structured generation: FAIL

Although the model appeared in the model discovery response,
the content generation request was unsuccessful.

### Troubleshooting Approach

- Confirmed SDK installation.
- Confirmed API authentication through model discovery.
- Preserved the original prompt and response schema.
- Changed only the configured model identifier.
- Improved error diagnostics with API key redaction.
- Repeated the structured generation test.

### Resolution

Changed the configured model to gemini-3.1-flash-lite.

Structured generation subsequently passed.

The exact provider-side cause of the original HTTP 404
was not independently established.

### Structured Generation Test

Input:

"Take me to Avalon Mall, stop for gas and coffee,
and arrive within 30 minutes."

Actual model output:

{
  "destination": "Avalon Mall",
  "stops": ["gas", "coffee"],
  "maxTotalMinutes": 30
}

### Test Results

| ID | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| AI-001-01 | SDK installation | Successful | v3.12.0 | PASS |
| AI-001-02 | API connectivity | Model catalog | Retrieved | PASS |
| AI-001-03 | Initial model generation | Valid JSON | HTTP 404 | FAIL |
| AI-001-04 | Replacement model generation | Valid JSON | Valid JSON | PASS |
| AI-001-05 | Destination extraction | Avalon Mall | Avalon Mall | PASS |
| AI-001-06 | Stop extraction | Gas, coffee | Gas, coffee | PASS |
| AI-001-07 | Stop order | Gas before coffee | Preserved | PASS |
| AI-001-08 | Time constraint | 30 minutes | 30 minutes | PASS |
| AI-001-09 | Response latency | Within 10 seconds | 1,296 ms | PASS |
| AI-001-10 | Token monitoring | Usage available | 109 tokens | PASS |

### Performance Metrics

| Metric | Observed Value |
|---|---:|
| Response latency | 1,296 ms |
| Target latency | 10,000 ms |
| Prompt tokens | 67 |
| Output tokens | 42 |
| Total tokens | 109 |
| Service tier | Standard |

These measurements represent one successful generation
request and are not aggregate performance statistics.

### Security and Privacy

- API key stored in the backend environment configuration.
- API key excluded from source code and client responses.
- Diagnostic error messages redact the configured API key.
- Synthetic navigation request used during provider testing.
- Model output does not contain generated coordinates,
  route distances, or estimated travel times.

### Known Limitations

- Free-tier quotas and billing status require verification.
- Model availability may change.
- Latency may vary between requests.
- Structured output does not guarantee semantic correctness.
- Provider timeout and quota-exhaustion recovery are pending.
- Two moderate npm dependency vulnerabilities were reported
  during installation and require investigation.

### Evidence

- Test script: backend/scripts/test-ai-generation.js
- Screenshot:
  docs/evidence/AI-001-structured-generation-success.png

### Final Status

PASS — Gemini provider connectivity and structured generation
verified using gemini-3.1-flash-lite.


## AI-002 — Production Trip Intent Schema and Prompt

### Objective

Define a validated contract between the AI model and the
deterministic navigation backend.

### Implementation

- Zod-based structured trip intent schema.
- JSON Schema generation for model-constrained output.
- Named and category-based intermediate stops.
- Required and optional stop classification.
- Hard and soft relative time constraints.
- Transportation profile allowlist.
- Cross-field validation.
- Targeted clarification responses.
- Versioned system prompt.
- Prompt-level security instructions.

### Prompt Configuration

Prompt version: 1.0.0

### Initialization Test

Actual output:

Prompt version: 1.0.0
Schema type: object
Schema fields:
- status
- destination
- stops
- constraints
- profile
- clarificationQuestion

Result: PASS.

### Architectural Decisions

- The AI model extracts travel intent.
- The backend validates all generated plans.
- External mapping services verify real-world locations.
- Route distances and durations are provider-derived.
- Explicit unsupported constraints must not be silently ignored.
- Tool execution remains under backend control.

### Known Limitations

- Production schema generation has been initialized but
  has not yet been tested with a live model response.
- Absolute arrival deadlines, budgets and accessibility
  constraints are not currently supported.
- Prompt instructions alone do not guarantee security.
- Agentic tool execution and constraint evaluation are pending.

### Final Status

PARTIAL PASS — Schema and prompt initialization verified.
Production model integration and behavioral tests pending.


### Additional Issue — Temporary Model Unavailability

Primary model: gemini-3.1-flash-lite

Observed failure:
- HTTP status: 503
- Provider reported temporary high demand.
- Production adapter correctly converted the failure
  into a controlled AIProviderError.
- Previously successful baseline generation also failed.

Troubleshooting:
- Repeated the known-good baseline test.
- Inspected the provider error message.
- Preserved the existing prompt and schema.
- Tested an alternative available model.

Alternative model: gemini-3.5-flash-lite

Observed results:
- Structured generation: PASS
- Destination and stop extraction: Correct
- Time constraint extraction: Correct
- Response latency: 1,361 ms
- Input tokens: 67
- Output tokens: 42
- Total tokens: 109

Resolution:
- Selected gemini-3.5-flash-lite as the primary model.
- Retained gemini-3.1-flash-lite as a potential fallback.

Automatic fallback execution remains pending.

This incident demonstrates the need for bounded retries,
alternative model selection, and conventional navigation
fallback during AI provider unavailability.