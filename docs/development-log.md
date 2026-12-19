# NavPilot AI — Daily Development Log

## Project Overview

**Project:** NavPilot AI  
**Assessment:** Hariat Technologies — Associate AI Engineer  
**Development timebox:** Five days  
**Developer:** Priyanka Saha

## Day 1 — Foundation and Architecture

**Date:** December 18, 2026

### Objectives

- Establish the development environment.
- Design the application architecture.
- Implement the frontend and backend foundation.
- Establish database connectivity.
- Integrate interactive mapping and location acquisition.

### Completed Activities

- Configured Ubuntu WSL and Node.js.
- Installed and configured PostgreSQL.
- Created a dedicated application database and database user.
- Established the GitHub repository and project structure.
- Developed the React frontend using Vite and Tailwind CSS.
- Implemented the Express.js backend.
- Configured PostgreSQL connection pooling.
- Created the database schema.
- Implemented the backend health-check endpoint.
- Integrated browser geolocation.
- Integrated Leaflet, React Leaflet and OpenStreetMap.
- Displayed the acquired user location on the interactive map.
- Documented the architecture and mapping provider selection.
- Committed and pushed map integration changes to GitHub.

### Engineering Decisions

- Selected PostgreSQL for relational data persistence.
- Separated frontend, backend, database and documentation layers.
- Selected free-tier mapping services to minimize development costs.
- Chose a provider-adapter architecture to reduce vendor dependency.
- Stored sensitive credentials in server-side environment variables.

### Verification

- Frontend application launched successfully.
- Backend health check passed.
- Database connectivity verified.
- Interactive map loaded successfully.
- Current location marker displayed.
- OpenStreetMap attribution displayed.

### Learning Outcomes

- React state management and component communication.
- Express middleware and REST API architecture.
- PostgreSQL connection pooling.
- Browser geolocation.
- Leaflet map integration.
- Architecture decision records.
- Secure credential management.

### Outstanding Verification

- Confirm production build and lint results.
- Verify location-permission denial behavior.

---

## Day 2 — Core Navigation Services

**Date:** December 19, 2026  
**Status:** In progress

### Objectives

- Validate external mapping providers.
- Implement geocoding and nearby place search.
- Implement single-destination and multi-stop routing.
- Develop reusable mapping provider adapters.
- Connect navigation services to the frontend.
- Begin natural-language trip planning.

### Completed Activities

- Created a Geoapify project and configured API credentials.
- Successfully tested Geoapify geocoding.
- Configured openrouteservice API credentials.
- Successfully tested single-destination routing.
- Successfully tested sequential multi-stop routing.
- Established reproducible provider test scripts.

### Verified Test Results

| Test ID | Description | Result |
| --- | --- | --- |
| GEO-001 | Manual geocoding smoke test | PASS |
| ORS-001 | Single-destination routing | PASS |
| ORS-002 | Multi-stop routing | PASS |

### Actual Routing Results

| Metric | Single Route | Multi-Stop Route |
| --- | --- | --- |
| Distance | 2.29 km | 8.26 km |
| Driving duration | 4.27 min | 16.07 min |
| Geometry points | 48 | 258 |
| Intermediate stops | 0 | 2 |

### Engineering Observations

- Geocoding can return multiple candidates, requiring ambiguity resolution.
- API chaining enables geographic coordinates to be passed directly to the routing provider.
- Multi-stop routing preserves the supplied waypoint order.
- Route optimization requires additional planning logic.
- Coordinate ordering differs between Leaflet and GeoJSON.
- Provider-generated travel durations do not establish verified live traffic or predictive accuracy.

### Learning Outcomes

- Geocoding and reverse geocoding.
- External API authentication.
- HTTP GET and POST requests.
- Asynchronous JavaScript.
- API chaining.
- Automated assertions.
- Smoke testing.
- GeoJSON and LineString geometry.
- Waypoints and route segments.
- Sequential routing versus route optimization.
- Detour cost.

### Remaining Activities

- Nearby place-search validation.
- Reusable mapping provider adapters.
- REST navigation endpoints.
- Frontend route visualization.
- AI model integration.
- Structured trip planning.
- Clarification and fallback mechanisms.
- Final daily verification and GitHub commit.

---

## Day 3 — Advanced Agentic AI

Status: Planned

## Day 4 — Reliability, Security and Evaluation

Status: Planned

## Day 5 — Final Documentation and Submission

Status: Planned