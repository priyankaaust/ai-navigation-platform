# Architecture Decision Record: Mapping Provider Selection

## Decision ID

ADR-001

## Project

NavPilot AI - Agentic AI Navigation Platform

## Status

Accepted for prototype development.
Provider integration and validation are pending.

## 1. Context

The project requires an AI-powered navigation platform
capable of interpreting natural-language travel requests,
resolving real-world locations, calculating multi-stop
routes, estimating arrival times and adapting to changes
in the user's location.

Google Maps Platform was initially considered because
of its comprehensive mapping, geocoding, places search
and routing capabilities.

However, the assessment does not mandate a specific
commercial mapping provider or require production-grade
traffic prediction.

Given the five-day development timebox, the project
prioritizes reliable baseline functionality, demonstrable
AI capabilities, cost efficiency and transparent
technical limitations.

## 2. Decision

The project adopts the following mapping stack:

| Component | Selected Technology |
| --- | --- |
| Interactive map | Leaflet and React Leaflet |
| Geographic data | OpenStreetMap |
| Map tiles | OpenStreetMap tile service |
| Geocoding | Geoapify |
| Nearby place search | Geoapify Places API |
| Route calculation | openrouteservice |
| Multi-stop routing | openrouteservice |
| Current location | Browser Geolocation API |
| Live location updates | Browser watchPosition API |
| Off-route detection | Custom deterministic logic |
| Constraint validation | Backend planning algorithm |

Leaflet and React Leaflet are open-source libraries.
OpenStreetMap provides open geographic data.
Geoapify and openrouteservice provide hosted API
services with free-tier offerings.

The project targets zero mapping-related development
costs within applicable free-tier limits and usage
policies.

## 3. Rationale

### 3.1. Cost Efficiency

The selected stack aims to avoid unnecessary commercial
API expenses during development, testing and assessment.

Free-tier services are appropriate for a low-volume
technical prototype, subject to account eligibility,
request quotas and provider usage policies.

Zero cost is a development target, not a guarantee of
unlimited free service.

### 3.2. Alignment with Assessment Requirements

The selected technologies can support the baseline
navigation functionality without requiring verified
live traffic information.

The assessment explicitly permits third-party mapping
services and open-source libraries.

It also prioritizes reliable implementation and
transparent limitations over broad but non-functional
demonstrations.

### 3.3. Separation of Responsibilities

Map visualization, geocoding, place search, routing
and AI reasoning are treated as separate concerns.

The AI model interprets user intent, while mapping
providers supply geographic and routing information.

Deterministic backend services validate constraints,
calculate journey duration and evaluate feasibility.

The AI model must not invent coordinates, destinations,
road conditions or travel times.

### 3.4. Reduced Vendor Lock-in

Provider-specific implementation will be encapsulated
behind mapping service adapters.

This design allows individual providers to be replaced
without significantly modifying the frontend, AI
orchestrator or constraint-solving logic.

A commercial mapping provider could be integrated
in the future if operational requirements justify it.

### 3.5. Development Timebox

The selected approach uses established libraries and
hosted APIs rather than implementing a custom mapping
engine or hosting geographic infrastructure.

This allows development effort to focus on agentic AI,
structured planning, tool validation, constraint
solving, reliability and evaluation.

## 4. Baseline Requirement Coverage

| Requirement | Proposed Implementation |
| --- | --- |
| Location permission | Browser Geolocation API |
| Current location | Browser Geolocation API |
| Location denial fallback | Manual address entry |
| Natural-language understanding | AI model adapter |
| Targeted clarification | AI orchestrator |
| Address resolution | Geoapify geocoding |
| Nearby place resolution | Geoapify Places API |
| Interactive map | React Leaflet |
| Route calculation | openrouteservice |
| Multi-stop journeys | openrouteservice waypoints |
| Travel distance | Routing provider response |
| Estimated arrival time | Route duration and stop durations |
| Live location updates | Browser watchPosition |
| Off-route detection | Geometric distance calculation |
| Route recalculation | Routing provider request |
| Trip history | PostgreSQL |
| History deletion | Authorized REST endpoints |
| AI timeout fallback | Conventional address entry |
| Required backend | Node.js and Express.js |
| Required database | PostgreSQL |

This table represents intended architectural coverage.
It does not constitute evidence that all features have
been implemented or successfully tested.

## 5. Advanced AI Capability Coverage

### Capability A: Agentic Trip Planning

The AI orchestrator will interpret natural-language
requests and produce structured trip plans.

Backend tools will resolve places, calculate routes,
validate tool arguments and handle provider failures.

The model will propose actions, while deterministic
backend services control execution and validation.

Material trip changes will require user confirmation.

### Capability B: Constraint-Based Planning

The backend will evaluate hard and soft constraints,
including arrival deadlines, required stops, stop
ordering and estimated visit durations.

Verified routing estimates will be used to calculate
journey feasibility and compare candidate plans.

Unsupported constraints will be identified explicitly
rather than silently assumed to be satisfied.

The system will explain infeasible requests and
propose alternatives where possible.

## 6. Known Limitations

### 6.1. No Verified Live Traffic

The selected routing service is not used as a source
of verified real-time traffic congestion.

Route durations may differ from actual travel times
because of congestion, weather, construction,
accidents or temporary road closures.

The application will not claim live traffic awareness.

### 6.2. Estimated Arrival Time Accuracy

Arrival times are estimates based on routing provider
durations, departure time and estimated stop durations.

They are not guaranteed arrival times.

Stop durations may be user-provided or explicitly
identified as assumptions.

Predictive accuracy is not claimed without measured
evaluation against actual journey outcomes.

### 6.3. Geographic and Place Data Coverage

OpenStreetMap and hosted mapping services may have
incomplete, outdated or inconsistent geographic data.

Some businesses, roads, entrances or parking facilities
may be missing or incorrectly classified.

Place resolution confirms a provider result, not an
independent guarantee of real-world accuracy.

Ambiguous results will require user clarification.

### 6.4. Business Information Availability

Opening hours, accessibility, parking availability,
fuel prices and other business attributes may not
always be available or current.

Missing information will be represented as unknown.

The AI model must not fabricate missing attributes.

A mandatory constraint cannot be reported as satisfied
when the required information is unavailable.

### 6.5. Free-Tier Usage Limits

Hosted services may impose restrictions on:

- Daily or monthly API requests.
- Requests per minute.
- Number of route waypoints.
- Route distance and complexity.
- Route optimization operations.
- Commercial or production usage.

The application is intended for limited assessment
and demonstration traffic.

Current quotas and account requirements must be
verified before integration.

### 6.6. External Provider Availability

The application depends on external mapping services
and internet connectivity.

Provider outages, timeouts, quota exhaustion or
invalid responses may temporarily prevent place
resolution or route calculation.

Manual address entry can bypass AI failure but cannot
replace an unavailable routing service.

### 6.7. GPS Accuracy

Browser geolocation accuracy depends on the device,
operating system, permissions, available sensors and
environmental conditions.

Desktop browsers may provide approximate locations.

GPS drift may cause incorrect off-route detection.

Location accuracy and consecutive position updates
will be considered before triggering recalculation.

### 6.8. Route Optimization Scope

The system will evaluate a bounded number of candidate
routes and stop combinations.

It does not guarantee a globally optimal solution
for every possible multi-stop journey.

Route comparisons will be based on available provider
data and explicitly supported constraints.

### 6.9. Map Tile Usage

OpenStreetMap geographic data is open, but public
tile infrastructure has its own usage policies.

Required attribution must remain visible.

Bulk downloading, excessive requests and unauthorized
offline tile prefetching will not be performed.

A dedicated tile provider or self-hosted infrastructure
may be required for higher-volume deployment.

### 6.10. Safety and Production Readiness

The application is an assessment prototype.

It is not a safety-certified navigation system and
must not be represented as production-ready.

It does not guarantee road safety, route availability
or compliance with temporary driving restrictions.

## 7. Risk Mitigation

| Risk | Mitigation |
| --- | --- |
| API quota exhaustion | Rate limiting and bounded requests |
| Provider timeout | Request timeout and limited retries |
| Provider outage | Clear errors and preserved user input |
| Ambiguous destination | Verified candidates and clarification |
| Missing place attributes | Explicit unknown status |
| AI hallucination | Schema and provider-response validation |
| GPS drift | Accuracy-aware off-route detection |
| Duplicate requests | Request deduplication and idempotency |
| Excessive route calculations | Bounded candidate evaluation |
| Vendor dependency | Provider adapter abstraction |
| API key exposure | Server-side environment variables |
| Location privacy | Minimum necessary data collection |

## 8. Provider Validation Plan

Before finalizing the integration, the following
checks will be performed:

- Confirm free-tier registration requirements.
- Verify API quotas and usage policies.
- Test geocoding of addresses in St. John's, NL.
- Test nearby gas station and coffee shop searches.
- Test routing between verified local destinations.
- Test routes containing multiple intermediate stops.
- Verify returned distance and duration values.
- Test ambiguous and invalid location requests.
- Test provider failure and timeout handling.
- Verify map attribution and API key protection.

Actual results will be recorded in the evaluation
documentation.

## 9. Future Improvements

If the prototype evolves into a production application,
potential improvements include:

- Integration of a verified live traffic provider.
- Historical travel-time analysis.
- Measured ETA prediction and uncertainty estimation.
- Improved business accessibility information.
- Commercial service-level agreements.
- Dedicated or self-hosted mapping infrastructure.
- Enhanced navigation safety and reliability testing.

These improvements are outside the current baseline
implementation scope unless explicitly demonstrated.

## 10. Conclusion

The selected mapping stack balances cost, technical
feasibility, development time and assessment objectives.

It is designed to support the required navigation
features while allowing development effort to focus
on agentic AI, constrained planning, validation,
reliability and security.

The project prioritizes verified geographic information,
functional implementation and transparent limitations
over unsupported claims of advanced functionality.

## 11. Official Provider References

- Leaflet: https://leafletjs.com/
- React Leaflet: https://react-leaflet.js.org/
- OpenStreetMap: https://www.openstreetmap.org/
- OSM Tile Policy: https://operations.osmfoundation.org/policies/tiles/
- Geoapify: https://www.geoapify.com/
- Geoapify Pricing: https://www.geoapify.com/pricing/
- openrouteservice: https://openrouteservice.org/
- openrouteservice API: https://openrouteservice.org/dev/

Provider terms, quotas and pricing must be checked
during implementation because they may change.
