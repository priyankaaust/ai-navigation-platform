# NavPilot AI — Baseline Demonstration Test Plan

This document provides a reproducible walkthrough of the application for reviewers following the recorded product demonstration. It organizes test cases by the eight baseline requirements in Assessment Section 2, in their original order. The identifiers BL-01 through BL-08 are local references assigned to the assessment's unnumbered bullets.

The steps below describe planned demonstrations and expected behaviour, not newly executed test results. Recorded test results are available in the [Evaluation Report](evaluation-results.md). Live provider results may vary; GPS movement and controlled dependencies are explicitly identified where used.

## Demonstration sequence

| Baseline | Requirement | What to demonstrate |
| --- | --- | --- |
| BL-01 | Location permissions, current location and graceful fallback | Allow/deny browser permission; enter a starting address |
| BL-02 | Natural-language destination and waypoint understanding; clarification | AI direct/multi-stop request and ambiguous destination |
| BL-03 | Verified geocoding and place resolution | Resolve public places and discover nearby stops |
| BL-04 | Route calculation, map, distance, ETA and multiple waypoints | Direct/multi-stop routes and time constraints |
| BL-05 | Live location, off-route detection and recalculation | Explicit GPS simulation and route update |
| BL-06 | Address/trip history, view and deletion controls | Save, refresh, retrieve and delete journeys |
| BL-07 | Node.js, Express.js, PostgreSQL and REST API | Health check, schema, API test and architecture |
| BL-08 | AI failure/timeout and conventional address fallback | Controlled failure tests, timeout budget, manual planning |

## Preparation

From the repository root, start the backend and frontend in separate terminals:

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

Run the following in a third terminal:

```bash
curl http://localhost:5000/api/health
```

Expected: healthy server and connected database. Open http://localhost:5173. Rehearse live provider requests before recording. Use public starting locations and do not display API credentials, private address information or environment files.

## BL-01 — Location permissions, current location and graceful fallback

| Test case | Steps and input | Expected behaviour |
| --- | --- | --- |
| BL-01.1 — Permission granted | Click **Use my current location** and grant browser permission. Rehearse privately if the location could disclose personal information. | Starting location is acquired when the browser provides a usable reading. |
| BL-01.2 — Permission denied | In site permissions, block location; refresh; click **Use my current location**. | Permission denial is handled with an appropriate message. |
| BL-01.3 — Manual fallback | Enter `Memorial University` as starting address; click **Find starting address**; confirm the intended candidate if necessary. | Verified starting location selected without GPS permission. |

**Presentation:** Show the permission control, denial handling and successful manual address selection. Explain that browser geolocation requires permission and that manual input provides a graceful fallback. Do not expose a residential location in the video; use the existing evidence if needed.

**Recorded evidence:** [GPS permission denied](evidence/UI-002-02-01-gps-permission-denied.png), [manual fallback](evidence/UI-002-02-02-manual-address-fallback.png).

## BL-02 — Natural-language destination, waypoints and clarification

Select AI planning, with Memorial University as the starting location.

| Test case | Input / steps | Expected behaviour |
| --- | --- | --- |
| BL-02.1 — Direct intent | "Take me to Avalon Mall." | Destination intent extracted; verified destination route displayed. |
| BL-02.2 — Multi-stop intent | "Take me to Avalon Mall. Stop for gas and grab a cup of coffee." | Destination and stop categories interpreted; actual places discovered and routed if available. |
| BL-02.3 — Ambiguous destination | "Take me to The Rooms." Select the intended candidate when clarification appears. | Multiple distinct candidates trigger clarification; the confirmed place is used for routing. |

**Presentation:** Show the request, verified stops, route and candidate selection. Explain that Gemini extracts intent as structured data; Zod validates it, and the backend executes approved operations. This is part of Advanced A.

**Acceptance scenario:** Ambiguous request. The Rooms previously returned museum and bus-stop candidates. Provider results can change; if ambiguity does not appear, show the previous screenshots or controlled ambiguity test and identify them as recorded evidence.

**Recorded evidence:** [AI multi-stop journey](evidence/UI-002-04-ai-multistop-journey-success.png), [clarification](evidence/UI-002-06-01-location-clarification.png), [confirmation](evidence/UI-002-06-02-location-confirmed.png).

## BL-03 — Verified geocoding and place resolution

| Test case | Steps and input | Expected behaviour |
| --- | --- | --- |
| BL-03.1 — Valid location | Manual starting address: Memorial University; destination: Avalon Mall. Plan the route. | Locations are resolved using mapping-provider results. |
| BL-03.2 — Nearby place | AI request: "Take me to Avalon Mall and find a nearby coffee shop." | A real candidate is obtained from the Places provider when available. |
| BL-03.3 — Unresolvable location (rehearsal/negative case) | Try a deliberately invented destination such as "XYZ Nonexistent Shopping Centre 987654." | No fabricated place. If confidence is insufficient, show clarification or resolution failure; inspect any provider candidates and do not assume they are correct. |

**Presentation:** Point out resolved names and map markers. Explain that Geoapify supplies geographic data and the application does not treat invented AI coordinates as verified locations. Reuse the earlier AI journey to avoid repeating an identical demonstration.

**Recorded evidence:** [Geocoding](evidence/GEO-001-geocoding-success.png), [nearby places](evidence/GEO-002-nearby-places-success.png), [service validation](evidence/SVC-001-geoapify-service-success.png). The new negative prompt is for rehearsal, not a previously verified result.

## BL-04 — Routing, map, distance, ETA and multi-stop support

### BL-04.1 — Direct manual journey

| Field | Input |
| --- | --- |
| Planning mode | Manual |
| Starting location | Memorial University |
| Destination | Avalon Mall |
| Optional waypoints | Blank |

Click **Plan my trip**.

**Expected:** Route geometry, start and destination markers, distance, estimated driving duration and no intermediate stops.

### BL-04.2 — Manual waypoint journey

Keep the same starting location and destination. Enter `The Rooms` as an optional waypoint, then plan the journey. Confirm the museum if asked.

**Expected:** Intermediate waypoint shown in the itinerary, multiple route segments and updated route estimates.

### BL-04.3 — AI multi-stop journey with time constraint

Select AI planning. Enter:

> Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes.

**Expected:** Structured intent, verified locations, fuel visit duration, optional coffee preference and feasibility assessment based on provider estimates. Actual stops and feasibility depend on provider results.

### BL-04.4 — Hard constraint conflict

Enter:

> Take me to Avalon Mall, stop for gas and coffee, and arrive within one minute.

**Expected:** Deterministic logic detects an infeasible mandatory condition and reports the conflict rather than fabricating a one-minute route.

### BL-04.5 — Soft constraint warning

Enter:

> Take me to Avalon Mall. I would prefer to arrive within one minute.

**Expected:** If the intent is interpreted as a preference, an unmet time preference yields a warning rather than a hard requirement conflict. If live interpretation differs, show the controlled soft-constraint test.

**Presentation:** Compare the direct route and multi-stop itinerary; point to distance, travel estimate, stop duration and the hard/soft constraint result. Explain that OpenRouteService returns route geometry and driving estimates, and backend business logic evaluates the feasibility of the journey. Gemini interprets requirements but does not calculate or invent travel times. Live traffic is not integrated; ETA is an estimate.

**Acceptance scenario:** Constraint conflict. This also supports Advanced A.

**Recorded evidence:** [Manual route](evidence/UI-002-03-manual-navigation-success.png), [multi-stop routing](evidence/ORS-002-multi-stop-success.png), [AI multi-stop journey](evidence/UI-002-04-ai-multistop-journey-success.png), [hard constraint conflict](evidence/UI-002-05-hard-constraint-conflict.png), [controlled evaluation](evaluation-results.md).

## BL-05 — Live location, off-route detection and recalculation

### Setup

Open http://localhost:5173/?simulateGps=1. Plan a manual journey from Memorial University to Avalon Mall. Click **Start live navigation** and confirm that the GPS simulation banner is visible. Open the browser developer console (F12). Type the commands individually; wait for the UI to update before continuing.

### BL-05.1 — Accurate simulated reading

```javascript
navTest.onRoute(0)
```

**Expected:** Simulated reading accepted, live marker shown and navigation state updated.

### BL-05.2 — Movement toward the destination

```javascript
navTest.onRoute(0.3)
```

Wait for the update, then:

```javascript
navTest.onRoute(0.5)
```

**Expected:** Live marker moves along the route; remaining distance and driving estimate update without unnecessary recalculation.

### BL-05.3 — Detect route deviation

```javascript
navTest.offRoute()
```

**Expected:** Possible route deviation detected; live marker is outside the original route.

### BL-05.4 — Recalculate the route

After observing the initial deviation, execute again:

```javascript
navTest.offRoute()
```

**Expected on provider success:** Changed route geometry, recalculation count increases and latest route estimate is displayed. GPS-based estimates may be temporarily unavailable until a usable on-route reading is received. On provider failure, the original route is retained and a meaningful error is displayed.

### BL-05.5 — Stop navigation

Click **Stop live navigation**.

**Expected:** Live tracking stops.

**Presentation:** Keep the simulation banner, live position, remaining distance, estimated driving time, deviation and recalculation counter visible. Explain that position is compared against route geometry, repeated evidence of deviation can trigger rerouting, and inaccurate readings are filtered. This is simulated movement, not physical GPS field testing or live traffic/disruption prediction.

**Recorded evidence:** [Insufficient accuracy](evidence/live-navigation/LIVE-001-01-insufficient-gps-accuracy.png), [accurate simulated reading](evidence/live-navigation/LIVE-001-02-accurate-gps-simulation.png), [route progress](evidence/live-navigation/LIVE-001-03-route-progress-simulation.png), [deviation](evidence/LIVE-002-01-route-deviation-detected.png), [reroute and ETA](evidence/LIVE-002-02-rerouting-eta-refresh.png), [GPS progress recovery](evidence/LIVE-002-03-gps-progress-recovery.png).

## BL-06 — Trip history, retrieval and deletion

Use the same browser session throughout. The implemented history is session-scoped saved journeys, including their destination and stop information, rather than a separate general-purpose address search history.

| Test case | Steps | Expected behaviour |
| --- | --- | --- |
| BL-06.1 — Save | Plan Memorial University to Avalon Mall; confirm/save the journey. | Trip appears in history. |
| BL-06.2 — Refresh | Refresh the same browser. | Trip remains available. |
| BL-06.3 — Retrieve | Select the saved journey from Trip History. | Stored journey data is retrieved. |
| BL-06.4 — Journey variation | Plan and save Memorial University to Avalon Mall via The Rooms. | Both intentional journey variants can be stored; duplicate retries of a single save operation are controlled by idempotency. |
| BL-06.5 — Delete | Delete one test journey and refresh. | Selected record is removed; other record remains. |

**Presentation:** Show saved history before and after refresh, retrieval and deletion. Explain anonymous browser sessions, PostgreSQL persistence and server-side ownership checks. Different journey requirements may be saved to the same destination. Do not delete unrelated saved records.

**Recorded evidence:** [Trip repository tests](evidence/DB-002-03-trip-repository-tests.png), [trip API tests](evidence/DB-002-05-trip-api-tests.png), [trip saved](evidence/DB-002-06-01-trip-saved.png).

## BL-07 — Required backend, PostgreSQL and REST API

### BL-07.1 — Backend availability

```bash
curl http://localhost:5000/
```

**Expected:** NavPilot AI backend running message.

### BL-07.2 — Database connectivity

```bash
curl http://localhost:5000/api/health
```

**Expected:** Healthy server and connected database.

### BL-07.3 — Database tables

```bash
psql -h localhost -U navigation_user -d navigation_db
```

Enter the database password privately. Run:

```sql
\dt
```

**Expected:** Six tables are present.

| Table | Prototype usage |
| --- | --- |
| sessions | Active anonymous session persistence |
| trips | Active trip persistence |
| stops | Active ordered-stop persistence |
| users | Schema foundation for future registered accounts |
| preferences | Schema foundation for personalization |
| evaluation_events | Schema foundation for database-backed evaluation; current evaluation reports use JSON |

Exit using `\q`.

### BL-07.4 — Navigation REST API

From the repository root:

```bash
cd backend
node scripts/test-navigation-api.js
```

**Expected:** Navigation API tests pass when the server and providers are available. The previously reported run passed 11/11 cases.

**Presentation:** Show the health response and API test summary. Open the [Architecture](architecture.md), [AI Design](ai-design.md) and [API Reference](api-reference.md). Explain the separation of React, Express, Gemini adapter, validated tool registry, mapping services, deterministic constraint logic and PostgreSQL. Show the database diagram. Explain parameterized queries, session ownership, transactions, environment-based secrets and rate limiting. No credentials should be displayed.

## BL-08 — AI failure, timeout and conventional fallback

### BL-08.1 — Controlled AI failure and timeout tests

From the repository root:

```bash
cd backend
npm test
```

Highlight the AI outage fallback, shared timeout budget, exhausted budget, late response rejection, preservation of the original request and failed mapping-tool cases.

**Expected:** Bounded attempts and meaningful fallback; late responses rejected; no fabricated route when the mapping tool fails. The assessment's AI response target is 10 seconds, not a guaranteed total journey-planning duration.

### BL-08.2 — Model fallback

Open the [recorded model fallback evidence](evidence/AI-007-automatic-model-fallback.png). Explain primary and fallback models, structured-response validation and the shared time budget.

### BL-08.3 — Manual navigation alternative

Return to Manual planning. Plan Memorial University to Avalon Mall without AI interpretation.

**Expected:** Conventional navigation remains usable when AI is unavailable, provided mapping services are functioning.

**Presentation:** Explain the actual observed DNS/provider failure and how error handling retained the previous route when rerouting failed. Use controlled test output and clearly labeled recorded evidence rather than intentionally disrupting the live network. Explain why a failed mapping request must not produce a made-up route.

**Acceptance scenario:** Provider/model outage. Also demonstrates Advanced A failed-tool recovery.

## Advanced capability and evaluation references

These references are included to help connect the baseline demonstrations to the two selected advanced capabilities without repeating the application walkthrough.

- **Advanced A — Agentic trip-planning orchestration:** BL-02, BL-03, BL-04 and BL-08; show structured intent, validated tools, deterministic feasibility, confirmation before saving and failed-tool recovery.
- **Advanced I — Self-checking AI, evaluation and observability:** BL-07 and BL-08; show the controlled test named "Untrusted place instructions do not execute" (acceptance scenario: untrusted place content), deterministic tests, integration report, latency, and CI.

The previously reported successful results are 28/28 deterministic cases, 7/7 live integration suites, 11/11 navigation API cases, 10/10 trip repository cases and 2/2 GitHub Actions jobs. Re-running tests can produce different results, particularly with live providers. These are recorded outcomes, not claims that the planned rehearsal has already passed.

To repeat live integration testing, ensure the backend and database are running, then execute from the backend directory:

```bash
npm run test:integration
```

Show the [Evaluation Report](evaluation-results.md), [Final Integration Results](integration-results-final.json), [Deterministic Evidence](evidence/EVAL-002-01-deterministic-regression-28-tests-passed.png) and [CI Evidence](evidence/CI-001-01-github-actions-regression-success.png). Monetary AI cost and formal clarification-quality scoring remain incomplete.

## Rehearsal checklist

Check each baseline after executing its applicable cases or preparing clearly labeled evidence for controlled or previously tested cases.

- [ ] BL-01 — Location permissions and fallback
- [ ] BL-02 — Natural-language understanding and clarification
- [ ] BL-03 — Verified place resolution
- [ ] BL-04 — Route calculations and constraints
- [ ] BL-05 — Simulated location progress and rerouting
- [ ] BL-06 — Trip history and deletion
- [ ] BL-07 — Backend, database and REST API
- [ ] BL-08 — AI failure and conventional fallback

Related documentation: [README](../README.md), [Reviewer Guide](reviewer-guide.md), [Advanced Capabilities](advanced-capabilities.md), [Known Limitations](known-limitations.md).
