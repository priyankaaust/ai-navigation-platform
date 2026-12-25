# NavPilot AI — REST API Reference

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform
**API:** v1.0.0 (local development prototype)
**Backend:** Node.js, Express, PostgreSQL and Zod

## 1. Overview

The REST API provides conventional and natural-language journey planning, verified geographic search, route computation, anonymous browser sessions and session-scoped trip history.

The frontend is responsible for collecting the user's input, requesting location permission, rendering routes and obtaining explicit confirmation before saving. The backend validates requests, performs AI and geographic orchestration, checks journey constraints and controls persistence.

This reference is based on the supplied current server, route, controller and validator source files, together with previously recorded live test responses. Request fields, defaults, endpoint paths, controller-level response envelopes and status codes are documented from those files. Service-generated response details are shown as representative or abbreviated examples where the full underlying service or repository source was not supplied. Examples must not be interpreted as guaranteed geographic results.

## 2. Local configuration

| Item | Value |
| --- | --- |
| Backend default base URL | http://localhost:5000 |
| API prefix | /api |
| Frontend default origin | http://localhost:5173 |
| Request format | JSON (Content-Type: application/json for JSON bodies) |
| Response format | JSON |
| Identity | Anonymous browser session for planning and trip persistence |
| Server binding | 127.0.0.1 |
| Body size limit | 100 KB |
| General API rate limit | 100 requests per 15 minutes |
| Additional AI planning limit | 10 requests per minute |

The port and allowed frontend origin are configurable through PORT and FRONTEND_URL. Start the database and configure the backend environment before running the server.

```bash
cd backend
npm ci
npm start
```

Run the frontend in a separate terminal if testing the browser interface:

```bash
cd frontend
npm ci
npm run dev
```

Provider credentials and database configuration are required for the relevant live operations. Follow the setup instructions in the [README](../README.md). Never pass backend provider credentials through a browser request or commit them to source control.

## 3. Endpoint summary

| Method | Path | Session middleware | Purpose |
| --- | --- | --- | --- |
| GET | / | No | Application information |
| GET | /api/health | No | Backend and database health |
| GET | /api/session | Yes | Establish or access anonymous session |
| POST | /api/navigation/resolve | No | Resolve a named place or clarify ambiguity |
| POST | /api/navigation/nearby | No | Search verified nearby places |
| POST | /api/navigation/plan | Yes | Plan a conventional single- or multi-stop journey |
| POST | /api/navigation/route | No | Compute a route from supplied coordinates |
| POST | /api/ai/plan | Yes | Interpret a natural-language request and plan a journey |
| POST | /api/trips | Yes | Save a confirmed journey |
| GET | /api/trips | Yes | List the session's saved trips |
| GET | /api/trips/:id | Yes | Retrieve a saved trip owned by the session |
| DELETE | /api/trips/:id | Yes | Delete a saved trip owned by the session |

Session middleware is not the same as requiring a registered-user login. There is no separate implemented account-login endpoint in the supplied server/router files.

## 4. API architecture and request flow

```mermaid
flowchart TB
    FE["React frontend"] --> API["Express REST API"]
    API --> MW["Helmet, CORS, JSON body limit and API rate limiting"]
    MW --> HEALTH["Application and health endpoints"]
    MW --> SESSION["Anonymous session endpoint"]
    MW --> NAV["Navigation router"]
    MW --> AI["AI router"]
    MW --> TRIPS["Trip router"]

    NAV --> V1["Navigation validation"]
    V1 --> NCTRL["Navigation controller"]
    NCTRL --> MAP["Geoapify and OpenRouteService services"]
    AI --> V2["AI rate limit, validation and session middleware"]
    V2 --> ACTRL["AI controller"]
    ACTRL --> PLAN["AI planner and validated tools"]
    PLAN --> MODEL["Gemini adapter"]
    PLAN --> MAP
    NCTRL --> STORE["Session-scoped proposed plan"]
    ACTRL --> STORE
    TRIPS --> OWN["Origin checks and session middleware"]
    OWN --> TCTRL["Trip controller"]
    TCTRL --> SAVE["Guarded save tool and trip repository"]
    STORE --> SAVE
    SAVE --> DB[("PostgreSQL")]

    classDef blue fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef violet fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef green fill:#dcfce7,stroke:#16a34a,color:#14532d
    class API,MW,NAV,AI,TRIPS,V1,V2,OWN blue
    class PLAN,MODEL,ACTRL violet
    class STORE,SAVE,DB green
```

The supplied navigation controller attaches plan identifiers only through its journey-planning action, while direct coordinate-based routing returns a route without calling the plan-store helper. AI planning also calls the plan-store helper. A returned proposed plan identifier is needed for saving; a direct route response or a destination string alone is not the save request contract.

## 5. Common request types

### 5.1 Coordinates

```json
{
  "latitude": 47.5735,
  "longitude": -52.7326
}
```

Latitude is numeric and ranges from -90 to 90. Longitude is numeric and ranges from -180 to 180. A coordinate object with unexpected properties is rejected. These coordinates are illustrative test inputs, not a request for the user's actual location.

A direct routing point additionally accepts an optional name of 1–300 characters.

### 5.2 Routing profiles

| Value | Meaning |
| --- | --- |
| driving-car | Car routing (default) |
| cycling-regular | Cycling |
| foot-walking | Walking |

These are the supported values in the conventional navigation validator. The AI planning endpoint extracts its routing profile from the validated AI intent; the caller does not supply a top-level profile there.

### 5.3 Nearby categories

The conventional nearby search supports:

- gas
- coffee
- pharmacy
- restaurant
- supermarket
- parking

A nearby category is different from a provider entity category. For example, coffee is a supported nearby-search value, whereas entertainment.museum is a provider entity-category string used in location disambiguation.

### 5.4 Strict request validation

The supplied request schemas use strict objects. Unknown top-level fields are rejected rather than silently accepted. Numeric fields must be JSON numbers; identifiers must be strings. The validators trim applicable strings and apply the documented defaults.

## 6. System and session endpoints

### 6.1 GET /

Returns application information without checking the database.

```bash
curl -s http://localhost:5000/
```

HTTP 200:

```json
{
  "application": "NavPilot AI",
  "message": "Backend server is running",
  "version": "1.0.0"
}
```

### 6.2 GET /api/health

Executes SELECT 1 against PostgreSQL to check backend connectivity.

```bash
curl -s http://localhost:5000/api/health
```

HTTP 200 — healthy (illustrative timestamp):

```json
{
  "status": "healthy",
  "server": "running",
  "database": "connected",
  "timestamp": "2026-12-23T14:37:46.289Z"
}
```

HTTP 503 — database unavailable:

```json
{
  "status": "unhealthy",
  "server": "running",
  "database": "disconnected"
}
```

The health endpoint checks the database, not Gemini, Geoapify or OpenRouteService availability.

### 6.3 GET /api/session

Runs session middleware and returns the following response if successful.

HTTP 200:

```json
{
  "status": "success",
  "message": "Anonymous session is active"
}
```

The response sets Cache-Control: no-store. Use a cookie jar to preserve the browser-session context when testing from a terminal:

```bash
curl -s -c navpilot.cookies -b navpilot.cookies \
  http://localhost:5000/api/session
```

The session credential is not intentionally returned in the JSON response. The exact cookie name, options, renewal behavior and expiry enforcement are defined in the session middleware, which was not part of the supplied source excerpt. The base database schema defines a 24-hour session expiry default; this alone does not guarantee automatic cleanup.

For browser clients, credentials must be included in cross-origin calls to session-dependent endpoints (for example, Axios withCredentials: true). The server enables credentialed CORS for its configured frontend origin. Do not mix localhost and 127.0.0.1 in a cookie-based demo.

## 7. Conventional navigation endpoints

### 7.1 POST /api/navigation/resolve

Resolves a place using a trusted mapping provider, optionally with geographic context, a confirmed place ID or an expected provider category.

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| query | String | Yes | Trimmed, 1–300 characters |
| origin | Coordinate object | No | Valid latitude and longitude |
| confirmedPlaceId | String | No | Trimmed, 1–512 characters |
| expectedCategory | String | No | Trimmed, 1–100 characters |

Request:

```json
{
  "query": "Avalon Mall",
  "origin": {
    "latitude": 47.5735,
    "longitude": -52.7326
  }
}
```

```bash
curl -s -X POST http://localhost:5000/api/navigation/resolve \
  -H 'Content-Type: application/json' \
  -d '{"query":"Avalon Mall","origin":{"latitude":47.5735,"longitude":-52.7326}}'
```

HTTP 200 — abbreviated successful response, with a placeholder for the real provider ID:

```json
{
  "status": "resolved",
  "location": {
    "placeId": "<provider-generated-place-id>"
  }
}
```

Additional location fields are returned by the location service. Actual place IDs, location coordinates and categories must come from the live result.

If a query is ambiguous, the service returns clarification candidates rather than selecting an arbitrary place. The controller passes the service result directly with HTTP 200. Candidate property names and the exact clarification payload are determined by the location service.

For example, the category-aware resolution test used The Rooms, whose museum and bus-stop entities have different place IDs:

```json
{
  "query": "The Rooms",
  "origin": {
    "latitude": 47.5735,
    "longitude": -52.7326
  },
  "expectedCategory": "entertainment.museum"
}
```

For explicit confirmation, use confirmedPlaceId equal to a real candidate ID returned by an earlier search. Invalid confirmed IDs were tested and rejected with HTTP 400.

### 7.2 POST /api/navigation/nearby

Searches for places in a supported nearby category around the supplied coordinates.

| Field | Type | Required | Validation/default |
| --- | --- | --- | --- |
| category | Enum | Yes | One of the six nearby categories in section 5.3 |
| latitude | Number | Yes | -90 to 90 |
| longitude | Number | Yes | -180 to 180 |
| radius | Number | No | 100–10000 meters; default 3000 |
| limit | Integer | No | 1–10; default 5 |

Request:

```json
{
  "category": "coffee",
  "latitude": 47.5735,
  "longitude": -52.7326,
  "radius": 3000,
  "limit": 5
}
```

```bash
curl -s -X POST http://localhost:5000/api/navigation/nearby \
  -H 'Content-Type: application/json' \
  -d '{"category":"coffee","latitude":47.5735,"longitude":-52.7326,"radius":3000,"limit":5}'
```

HTTP 200 — controller response envelope, illustrated with no matches:

```json
{
  "status": "success",
  "count": 0,
  "places": []
}
```

In a previously successful REST test, five nearby places were returned. The count is the actual length of the places array, which may be less than the requested limit. Place objects are normalized by the provider service. A zero-result search is distinguishable from a provider failure.

### 7.3 POST /api/navigation/plan

Plans a conventional journey using a valid origin, named destination and optional ordered waypoints. The backend resolves locations and calculates the journey. It invokes session middleware and attaches proposed-plan context through the plan-store service.

| Field | Type | Required | Validation/default |
| --- | --- | --- | --- |
| origin | Coordinate object | Yes | Valid latitude and longitude |
| destination | String | Yes | Trimmed, 1–300 characters |
| waypoints | Array of strings | No | Up to 8; each 1–300 characters; default [] |
| profile | Routing profile | No | Default driving-car |
| confirmedLocations | Object of index-to-place-ID strings | No | Default {}; valid location indexes and place IDs |
| expectedCategories | Object of index-to-category strings | No | Default {}; valid location indexes and category strings |

The zero-based keys identify locations in the ordered waypoints followed by the destination. The final destination has index equal to waypoints.length. A request without waypoints has only index "0" for the destination. Indexes must be non-negative decimal strings without leading zeros, except "0". Index 99 for a single-destination journey is rejected.

Single-destination request:

```json
{
  "origin": {
    "latitude": 47.5735,
    "longitude": -52.7326
  },
  "destination": "Avalon Mall"
}
```

Multi-stop request:

```json
{
  "origin": {
    "latitude": 47.5735,
    "longitude": -52.7326
  },
  "destination": "Avalon Mall",
  "waypoints": ["The Rooms"],
  "profile": "driving-car",
  "expectedCategories": {
    "0": "entertainment.museum"
  }
}
```

The category applies to the intermediate waypoint at index 0. To confirm a candidate, add the confirmedLocations key for the corresponding location index, using its actual provider place ID.

```bash
curl -s -c navpilot.cookies -b navpilot.cookies \
  -X POST http://localhost:5000/api/navigation/plan \
  -H 'Content-Type: application/json' \
  -d '{"origin":{"latitude":47.5735,"longitude":-52.7326},"destination":"Avalon Mall"}'
```

HTTP 200 — the controller returns the service result as enriched by attachPlanId. A successful journey has status success; ambiguity may produce a clarification result instead.

Abbreviated representative success payload:

```json
{
  "status": "success",
  "planId": "<UUID returned by the plan-store service>"
}
```

The full response contains the journey details generated by the navigation and plan-store services. Inspect the real response for route, location and geometry properties. The plan identifier shown above is a placeholder, not a valid ID for saving a trip.

The response sets Cache-Control: no-store. Do not assume every HTTP 200 response contains a savable journey: inspect the application outcome and check for a planId.

### 7.4 POST /api/navigation/route

Computes a direct route from coordinates without having to geocode destination names. The live-navigation feature uses this endpoint to request route recalculation after route deviation.

| Field | Type | Required | Validation/default |
| --- | --- | --- | --- |
| points | Array of point objects | Yes | 2–10 points; valid coordinates; optional name 1–300 characters |
| profile | Routing profile | No | Default driving-car |

Request:

```json
{
  "points": [
    {
      "latitude": 47.5735,
      "longitude": -52.7326,
      "name": "Starting location"
    },
    {
      "latitude": 47.5648,
      "longitude": -52.7535,
      "name": "Test destination"
    }
  ],
  "profile": "driving-car"
}
```

The coordinates are illustrative test routing inputs. They are not a claim that the destination point corresponds to a verified named business.

```bash
curl -s -X POST http://localhost:5000/api/navigation/route \
  -H 'Content-Type: application/json' \
  -d '{"points":[{"latitude":47.5735,"longitude":-52.7326},{"latitude":47.5648,"longitude":-52.7535}],"profile":"driving-car"}'
```

HTTP 200 — controller envelope with abbreviated example route fields:

```json
{
  "status": "success",
  "route": {
    "distanceKm": 3.0793,
    "durationMinutes": 6.485
  }
}
```

The distance and duration above come from a previously successful routing service observation, not a live calculation for the example coordinates. The routing service also returns route geometry and other route information. The exact geometry shape and segment fields are service-defined and not reproduced here because the source excerpt does not contain them.

This endpoint does not invoke session middleware or attach a savable plan ID in the supplied controller. Route estimates are not live-traffic guarantees. If recalculation fails, the browser may retain the previous route and show a warning, as demonstrated during the provider outage.

## 8. AI journey planning

### 8.1 POST /api/ai/plan

Interprets a natural-language travel request, validates structured intent, resolves actual places, computes a route and evaluates supported time constraints.

| Field | Type | Required | Validation/default |
| --- | --- | --- | --- |
| request | String | Yes | Trimmed, 1–2000 characters |
| origin | Coordinate object | Yes | Finite numeric coordinates in geographic range |
| confirmedLocations | Object of string-to-place-ID entries | No | Default {}; keys destination or stop_0 through stop_7; IDs 1–512 characters |

The AI confirmation keys are semantic names, unlike the conventional endpoint's numeric indexes. Do not use a numeric key, expectedCategories, a direct profile field, or arbitrary tool definitions in an AI request. The strict AI request schema rejects unsupported fields.

Request:

```json
{
  "request": "Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes.",
  "origin": {
    "latitude": 47.5735,
    "longitude": -52.7326
  }
}
```

```bash
curl -s -c navpilot.cookies -b navpilot.cookies \
  -X POST http://localhost:5000/api/ai/plan \
  -H 'Content-Type: application/json' \
  -d '{"request":"Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes.","origin":{"latitude":47.5735,"longitude":-52.7326}}'
```

### 8.2 Successful journey

The following is a condensed example based on the recorded successful live REST request. The earlier test transcript summarized destination, stops, route, evaluation and metadata; it did not capture the raw full JSON response. This example therefore illustrates the information returned, rather than promising the exact nesting of every service-generated object. A currently returned planId must be used for saving.

```json
{
  "status": "success",
  "destination": "Avalon Mall",
  "stops": [
    {
      "name": "North Atlantic",
      "durationMinutes": 5,
      "required": true
    },
    {
      "name": "Tim Hortons",
      "durationMinutes": 10,
      "required": false
    }
  ],
  "route": {
    "distanceKm": 4.3196,
    "durationMinutes": 9.143333333333334
  },
  "evaluation": {
    "status": "satisfied",
    "feasible": true,
    "travelMinutes": 9.143333333333334,
    "stopMinutes": 15,
    "totalMinutes": 24.143333333333334,
    "maxTotalMinutes": 30,
    "deadlineType": "hard",
    "overrunMinutes": 0,
    "requiresConfirmation": false
  },
  "metadata": {
    "provider": "gemini",
    "model": "gemini-3.1-flash-lite",
    "promptVersion": "1.0.0",
    "latencyMs": 1796,
    "inputTokens": 513,
    "outputTokens": 172,
    "totalTokens": 685,
    "fallbackUsed": true,
    "totalLatencyMs": 2373
  }
}
```

The actual response may include structured intent, full place and route objects, tool trace, assumptions and plan-store fields. The AI controller returns HTTP 200 with the service result enriched by attachPlanId, and Cache-Control: no-store.

The AI deadline in this example is a 30-minute relative time constraint. Journey arithmetic is calculated by deterministic application logic, not guessed by the model.

### 8.3 Clarification and constraint outcomes

The AI controller sends HTTP 200 for ordinary planner outcomes, so the frontend examines the JSON status and evaluation rather than treating every HTTP 200 as a ready journey.

| Application outcome | Behaviour |
| --- | --- |
| success | Present verified journey and evaluation |
| Missing or ambiguous location | Ask for clarification or present verified candidates |
| constraint_conflict | Explain an incompatible hard constraint and request a user decision |
| Soft constraint warning | Present the route with an explanation of the estimated overrun |
| fallback_required | Offer conventional planning with the original input preserved |
| Provider exception | Error handler maps the exception to an HTTP error |

The exact clarification status string and candidate nesting are service-defined; inspect the actual response before implementing a new client. For an AI ambiguity at the destination, resend the same original request and origin with confirmedLocations.destination set to the returned candidate place ID. A stop candidate uses its corresponding stop_0 through stop_7 key.

A hard conflict must not silently remove required stops or turn the journey into an unconditional success. A mapping failure does not permit invented geometry or coordinates.

### 8.4 AI-unavailable fallback

Earlier recorded HTTP 200 fallback response:

```json
{
  "status": "fallback_required",
  "message": "AI planning is temporarily unavailable. Please use conventional address entry.",
  "fallback": {
    "mode": "manual",
    "originalRequest": "Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes."
  },
  "toolTrace": []
}
```

The user can switch to manual journey planning instead of losing the original request. Mapping-provider errors may still affect manual route planning when those providers are unavailable.

The AI adapter targets a shared 10-second generation budget across eligible model attempts. This target does not apply to the full end-to-end journey, which also includes geographic resolution and routing.

### 8.5 AI rate limit

The AI router adds a limit of 10 AI planning requests per minute, in addition to the global API limit. When this specific limiter is exceeded, the configured JSON message is:

```json
{
  "error": "Too many AI requests. Please try again shortly.",
  "code": "AI_RATE_LIMIT_EXCEEDED"
}
```

The expected rate-limit HTTP status is 429. The generic global limiter uses its own default response rather than this custom AI-specific JSON message.

See [AI design](ai-design.md) and [Evaluation results](evaluation-results.md) for tool orchestration, fallback and test evidence.

## 9. Trip persistence and history

Trip endpoints require session middleware. All trip-router responses set Cache-Control: no-store. The router also checks the Origin header for POST and DELETE: if an Origin is supplied and does not match the configured frontend origin, it responds with HTTP 403. Requests without an Origin header are permitted by this specific check, including local cURL requests; this is not a substitute for session ownership or full deployment security.

### 9.1 Save workflow

```mermaid
sequenceDiagram
    actor U as User
    participant F as Frontend
    participant P as Planning API
    participant S as Plan store
    participant T as Trip API
    participant DB as PostgreSQL

    U->>F: Enter travel request or destination
    F->>P: POST AI or manual plan with session
    P->>S: Attach proposed plan context
    P-->>F: Return planning outcome and plan ID
    F-->>U: Show route and itinerary
    U->>F: Explicitly confirm saving
    F->>T: POST /api/trips with planId and idempotencyKey
    T->>T: Validate request and session
    T->>S: Resolve confirmed proposal through save tool
    T->>DB: Persist trip and ordered stops
    alt New save
        T-->>F: HTTP 201, trip result
    else Recognized idempotent retry
        T-->>F: HTTP 200, trip result
    end
    F->>T: GET /api/trips
    T->>DB: Retrieve session-owned records
    T-->>F: History list
```

The store is accessed through backend services, not through a public arbitrary tool endpoint. A client must use a proposed plan from its own session. Exact plan-store expiry and error details are determined by the service source, not by the HTTP controller alone.

### 9.2 POST /api/trips

Saves a user-confirmed, server-generated proposed journey.

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| planId | UUID string | Yes | Valid UUID; must refer to the eligible proposed plan |
| idempotencyKey | UUID string | Yes | Valid UUID; retain for retries of a single save |
| confirmed | Boolean literal | Yes | Must be true |

Request example (replace planId with the real returned UUID):

```json
{
  "planId": "8f3fe71e-336e-4e3d-b25b-095879af6d38",
  "idempotencyKey": "6b89c445-a6e7-40d9-aba0-96864c9a56e2",
  "confirmed": true
}
```

Both UUIDs are illustrative. A syntactically valid UUID is not proof that a plan exists or that a session owns it.

The controller calls the allow-listed save_trip operation with the validated body, session ID from middleware and userConfirmed: true. Confirmation is enforced by the literal true request validator before this controller is reached.

HTTP 201 — a new trip saved:

```json
{
  "status": "success",
  "trip": {
    "duplicate": false
  }
}
```

HTTP 200 — a duplicate/idempotent save recognized:

```json
{
  "status": "success",
  "trip": {
    "duplicate": true
  }
}
```

These are abbreviated response examples. The controller includes the actual save-tool result in trip and selects HTTP 200 when result.duplicate is truthy; otherwise it selects HTTP 201. The trip object may include additional persistence fields.

Idempotency prevents repetition of the same save operation; it does not prohibit intentional new journeys with the same destination. Use a new key for a genuinely new user-confirmed save. Reuse the original key for retries of the same operation.

Do not supply coordinates, route geometry, arbitrary SQL, or a session identifier in the save body. Those fields are not accepted by saveTripSchema.

### 9.3 GET /api/trips

Lists saved trips for the current session.

```bash
curl -s -c navpilot.cookies -b navpilot.cookies \
  http://localhost:5000/api/trips
```

HTTP 200 — empty history example:

```json
{
  "status": "success",
  "count": 0,
  "trips": []
}
```

The trips array contains the session's saved trip records, with count equal to its length. The supplied controller does not define public pagination parameters. Exact record fields and ordering are defined by the repository.

### 9.4 GET /api/trips/:id

Retrieves a saved trip, using a valid trip UUID from the user's session history.

```bash
TRIP_ID='replace-with-a-real-saved-trip-uuid'
curl -s -b navpilot.cookies -c navpilot.cookies \
  "http://localhost:5000/api/trips/$TRIP_ID"
```

HTTP 200 — abbreviated example:

```json
{
  "status": "success",
  "trip": {}
}
```

Here the empty object is only a placeholder for the actual saved trip snapshot. A successful lookup returns the repository record, not a guaranteed empty object.

HTTP 400 for invalid UUID:

```json
{
  "error": "Invalid trip identifier"
}
```

HTTP 404 if no trip is returned for this session:

```json
{
  "error": "Trip not found"
}
```

The repository tests confirmed unauthorized reads were rejected. A missing or other-session trip must not disclose another session's private trip content.

### 9.5 DELETE /api/trips/:id

Deletes the selected trip for the current session. Use only after the user chooses to delete that particular saved trip.

```bash
TRIP_ID='replace-with-a-real-saved-trip-uuid'
curl -s -b navpilot.cookies -c navpilot.cookies \
  -X DELETE "http://localhost:5000/api/trips/$TRIP_ID"
```

HTTP 200:

```json
{
  "status": "success",
  "message": "Trip deleted successfully"
}
```

An invalid identifier returns HTTP 400 and a missing/non-owned record returns HTTP 404, using the same error bodies as the GET detail endpoint. A successful deletion was verified, including cascade deletion of ordered stops in the repository tests.

### 9.6 Untrusted mutation origin

HTTP 403 for a supplied, non-matching Origin header:

```json
{
  "error": "Untrusted request origin"
}
```

This applies to POST and DELETE within the trip router. See [Security and privacy](security-privacy.md) for the limits of origin checks and session-based authentication.

## 10. HTTP status and error handling

| HTTP status | Meaning in this API | Example |
| --- | --- | --- |
| 200 | Successful HTTP operation or a normal planning outcome | Route, clarification, fallback, history, recognized duplicate save |
| 201 | New saved trip | POST /api/trips |
| 400 | Invalid input | Zod validation failure, invalid trip ID, malformed JSON |
| 403 | Rejected request origin | Unexpected Origin on POST/DELETE trip mutation |
| 404 | Missing endpoint or inaccessible/missing trip | Unknown URL or trip not found |
| 413 | Request body exceeds configured limit | JSON larger than 100 KB |
| 429 | Rate limit exceeded | AI-specific or general API rate limiting |
| 500 | Unexpected server error | Unhandled internal failure |
| 502 | Provider error | Mapping connection failure |
| 503 | Provider or database unavailable | Health check fails; mapped provider error |
| 504 | Provider timeout | Mapped request timeout |

Error-handler mappings are based on earlier reported tests. Not every route uses an identical response body: trip identifier/origin errors and endpoint-not-found are emitted directly, the validation middleware emits detailed issues, and a specific AI limiter has its own message.

A recorded validation error:

```json
{
  "error": "Request validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    {
      "field": "origin.latitude",
      "message": "Too big: expected number to be <=90"
    }
  ]
}
```

A recorded mapping network failure (HTTP 502):

```json
{
  "error": "Unable to connect to mapping provider",
  "code": "PROVIDER_ERROR"
}
```

An unknown endpoint (HTTP 404):

```json
{
  "error": "Endpoint not found"
}
```

The previously tested ProviderError mappings use INVALID_REQUEST for 400, PROVIDER_ERROR for 502, PROVIDER_UNAVAILABLE for 503, and PROVIDER_TIMEOUT for 504. AI provider exhaustion can instead produce a normal fallback outcome with HTTP 200.

A frontend should distinguish HTTP errors from normal structured planning outcomes. An earlier network outage caused route recalculation to fail with HTTP 502; the frontend retained the previous route rather than fabricating a replacement.

## 11. Reproducible terminal walkthrough

### User story

As a user, I want to plan an AI journey, review it, save it once and later retrieve my trip history.

Run the following examples only against a configured local development server. The cookie jar persists the same session across separate requests. Use a private temporary directory so session credentials are not accidentally committed.

```bash
BASE=http://localhost:5000
DEMO_DIR=$(mktemp -d)
chmod 700 "$DEMO_DIR"
COOKIE="$DEMO_DIR/navpilot.cookies"

curl -sS -c "$COOKIE" -b "$COOKIE" "$BASE/api/session"

curl -sS -c "$COOKIE" -b "$COOKIE" \
  -X POST "$BASE/api/ai/plan" \
  -H 'Content-Type: application/json' \
  -d '{
    "request": "Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes.",
    "origin": {"latitude":47.5735,"longitude":-52.7326}
  }' > "$DEMO_DIR/plan.json"

python3 -m json.tool "$DEMO_DIR/plan.json"
```

Inspect the planning result. If it requests clarification, reports a hard conflict, requires fallback, or contains an error, resolve that state instead of saving. If the journey is successful, retrieve its returned planId. The code below assumes the plan identifier is attached at the top level, as suggested by the save contract; if not, inspect the actual plan-store response and use the correct location.

Only after reviewing the journey and explicitly choosing to save:

```bash
PLAN_ID=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["planId"])' "$DEMO_DIR/plan.json")
KEY=$(python3 -c 'import uuid; print(uuid.uuid4())')

python3 - "$PLAN_ID" "$KEY" > "$DEMO_DIR/save.json" <<'PY'
import json
import sys
print(json.dumps({
    "planId": sys.argv[1],
    "idempotencyKey": sys.argv[2],
    "confirmed": True
}))
PY

curl -sS -c "$COOKIE" -b "$COOKIE" \
  -X POST "$BASE/api/trips" \
  -H 'Content-Type: application/json' \
  --data-binary @"$DEMO_DIR/save.json" \
  -w '\nHTTP Status: %{http_code}\n'
```

A new successful save returns HTTP 201. A retry recognized as a duplicate returns HTTP 200. To test idempotency, repeat the exact same save request and key within the same eligible session, then verify the history count.

```bash
curl -sS -c "$COOKIE" -b "$COOKIE" "$BASE/api/trips" | python3 -m json.tool
```

Copy an actual trip identifier from this history result, not the proposal's plan ID, to retrieve or deliberately delete one trip using the commands in section 9.

The temporary files contain session credentials and travel information. Keep them private and remove them after the test:

```bash
rm -f "$DEMO_DIR/navpilot.cookies" "$DEMO_DIR/plan.json" "$DEMO_DIR/save.json"
rmdir "$DEMO_DIR"
```

Do not run the deletion endpoint against a trip you intend to keep. Local temporary-file cleanup is separate from deleting the saved database record.

## 12. API validation and evaluation evidence

| Reported test | Result |
| --- | --- |
| Named location resolution | PASS |
| Nearby coffee shops | PASS |
| Direct coordinate-based route | PASS |
| Single-destination journey | PASS |
| Multi-stop journey | PASS |
| Ambiguous location clarification | PASS |
| Selected candidate confirmed | PASS |
| Invalid confirmation rejected | PASS |
| Unsupported nearby category rejected | PASS |
| Invalid location constraint index rejected | PASS |
| Unexpected request field rejected | PASS |
| AI REST invalid coordinates, empty request, unauthorized tool field | PASS (3 cases) |
| Error-handler cases | PASS (7 cases) |
| Trip repository suite including idempotency and ownership | PASS (10 cases) |
| AI orchestration, security and advanced deterministic suite | PASS (28 cases) |
| Live integration evaluation | PASS (7 suites in the successful recorded run) |

To reproduce the reported automated test suites:

```bash
cd backend
npm ci
npm test
```

With the backend running when required, database configured and live provider credentials available:

```bash
node scripts/test-navigation-api.js
npm run test:integration
```

The integration suite depends on external service availability. Earlier network and provider failures were recorded; a later live integration run passed all seven suites. See [Evaluation results](evaluation-results.md) for the distinction between deterministic tests, live integrations and browser simulation.

## 13. Source files and scope

| File | Responsibility |
| --- | --- |
| [server.js](../backend/src/server.js) | App mounting, middleware, application/health/session endpoints |
| [navigation.routes.js](../backend/src/routes/navigation.routes.js) | Conventional navigation endpoint definitions |
| [ai.routes.js](../backend/src/routes/ai.routes.js) | AI endpoint and dedicated rate limiter |
| [trip.routes.js](../backend/src/routes/trip.routes.js) | Trip endpoints, no-store, origin checks and session middleware |
| [navigation.validator.js](../backend/src/validators/navigation.validator.js) | Navigation request schemas |
| [ai.validator.js](../backend/src/validators/ai.validator.js) | AI request schema |
| [trip.validator.js](../backend/src/validators/trip.validator.js) | Trip save body and identifier validation |
| [navigation.controller.js](../backend/src/controllers/navigation.controller.js) | Navigation service invocation and response envelopes |
| [ai.controller.js](../backend/src/controllers/ai.controller.js) | AI planning and proposal context |
| [trip.controller.js](../backend/src/controllers/trip.controller.js) | Save, list, retrieve and delete handling |
| [session.middleware.js](../backend/src/middleware/session.middleware.js) | Anonymous session context |
| [plan-store.service.js](../backend/src/services/plan-store.service.js) | Proposed-plan context and identifiers |
| [trip.repository.js](../backend/src/repositories/trip.repository.js) | Session-scoped trip persistence |
| [error-handler.js](../backend/src/middleware/error-handler.js) | Centralized error handling |

This is a documentation artifact, not a generated OpenAPI contract or a new test execution. A full machine-readable schema for nested service-generated journey, geometry, candidate and trip records would require inspection of the corresponding services and repository plus current raw JSON responses. No production authentication protocol or public API deployment is implied.

## Related documentation

- [System architecture](architecture.md)
- [AI design](ai-design.md)
- [Advanced capabilities](advanced-capabilities.md)
- [Evaluation results](evaluation-results.md)
- [Security and privacy](security-privacy.md)
- [Known limitations](known-limitations.md)
