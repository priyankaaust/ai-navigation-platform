# NavPilot AI — System Architecture

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform
**Scope:** Functional navigation prototype — baseline requirements and selected Advanced A (AI orchestration) and Advanced I (evaluation).

## 1. Overview

NavPilot AI interprets natural-language travel requests, resolves verified places, calculates multi-stop routes, evaluates time constraints and supports location-aware navigation and rerouting.

The central architecture decision is to separate probabilistic AI interpretation from deterministic application decisions. Gemini extracts a structured travel intent; the backend validates it, executes approved tools, retrieves geographic data from external providers and evaluates the resulting journey. The model is not an authoritative source of coordinates, road geometry or route duration.

The system follows a modular architecture with a React presentation layer, Express REST API, orchestration and business services, dedicated provider adapters and PostgreSQL persistence. Automated evaluation runs independently of the interactive request flow.

## 2. System architecture

```mermaid
flowchart TB
    U["User"] --> FE["React / Vite frontend"]
    GPS["Browser geolocation"] --> FE
    FE --> MAP["Leaflet / React Leaflet"]
    OSM["OpenStreetMap tiles"] --> MAP
    FE --> LIVE["Live navigation hook"]
    FE -->|"REST / JSON"| API["Express REST API"]
    LIVE -->|"Recalculate remaining route"| API

    subgraph BE["Backend"]
        API --> MW["Security, sessions and request validation"]
        MW --> NAV["Navigation service"]
        MW --> AI["AI planner service"]
        MW --> TRIP["Trip service"]
        AI --> GA["Gemini adapter"]
        AI --> TOOLS["Validated tool registry"]
        AI --> CE["Deterministic constraint engine"]
        NAV --> GEO["Geoapify service"]
        NAV --> ROUTE["Routing service"]
        TOOLS --> GEO
        TOOLS --> ROUTE
        TOOLS --> DURATION["Stop-duration estimation"]
        TRIP --> REPO["Trip repository"]
    end

    GA <-->|"Structured intent"| GEMINI["Google Gemini primary / fallback models"]
    GEO <--> GP["Geoapify geocoding and Places APIs"]
    ROUTE <--> ORS["OpenRouteService API"]
    REPO <--> DB[("PostgreSQL")]

    classDef frontend fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef backend fill:#e0e7ff,stroke:#6366f1,color:#312e81
    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef external fill:#ffedd5,stroke:#ea580c,color:#7c2d12
    classDef data fill:#dcfce7,stroke:#16a34a,color:#14532d
    class FE,GPS,MAP,LIVE frontend
    class API,MW,NAV,TRIP,GEO,ROUTE,DURATION backend
    class AI,GA,TOOLS,CE ai
    class GEMINI,GP,ORS,OSM external
    class REPO,DB data
```

The diagram shows the main runtime paths. Trip saving is a separate, user-confirmed operation. The tool registry also defines a guarded save operation; the AI planning workflow does not automatically persist a proposed journey.

## 3. Technology stack and layers

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Presentation | React 19, Vite 8, Tailwind CSS 4 | Journey input, controls, visualization and feedback |
| Maps | Leaflet, React Leaflet, OpenStreetMap | Render map tiles, markers and route geometry |
| Location | Browser Geolocation API | Permission handling and location readings |
| API | Node.js 24, Express 5 | REST requests, controllers, middleware and error handling |
| Validation | Zod 4 | Request, structured AI output and tool argument validation |
| Security | Helmet, CORS, express-rate-limit, cookie-parser | Security headers, cross-origin configuration, rate limiting and session handling |
| AI | Google Gen AI SDK, Gemini Flash-Lite | Natural-language intent extraction |
| Geographic integration | Geoapify, OpenRouteService | Verified places and routing estimates |
| Persistence | PostgreSQL, node-postgres | Session-scoped trip snapshots and history |
| Evaluation | Node.js assertions, mock dependencies, evaluation runner | Regression and live integration tests |
| Continuous integration | GitHub Actions | Automated backend regression and frontend build validation |

## 4. Component responsibilities

### 4.1 Presentation layer

The frontend supports AI and conventional planning, starting-address resolution, browser location permissions, ambiguity clarification, map rendering, journey summaries, time-constraint feedback, live navigation controls and saved trip history.

The live navigation hook accepts eligible GPS readings, estimates progress and requests recalculation when persistent deviation from the planned route is detected. A development-only simulation mode permits repeatable demonstration of movement and deviation without driving.

### 4.2 REST API and middleware

Express controllers delegate application operations to services. Middleware validates requests, handles session context, applies security headers and rate limits, and returns appropriate HTTP errors.

The conventional navigation API exposes place resolution, nearby search, journey planning and coordinate-based route computation under `/api/navigation`. AI planning is exposed under `/api/ai/plan`. See the [API reference](api-reference.md) for endpoint details.

### 4.3 AI planner service

The planner coordinates intent extraction, clarification, destination and stop resolution, approved tool execution, route calculation and time evaluation. It preserves requested stop order and distinguishes required stops from optional stops.

If AI interpretation is unavailable, the planner returns a manual-planning fallback and preserves the original request. If a mapping tool fails, it must not fabricate an alternative location or route.

### 4.4 Gemini adapter

The adapter isolates communication with the external AI provider. It uses a versioned prompt and structured JSON output, then validates the returned plan before orchestration proceeds.

The configured primary model is `gemini-3.5-flash-lite`, with `gemini-3.1-flash-lite` as the fallback option. Configuration is supplied through environment variables.

The adapter provides bounded retries, shared AI time-budget handling, rejection of late results, normalized provider errors and model/token metadata. The 10-second budget applies to AI generation attempts, not the full mapping and routing workflow. It is a target enforced by the adapter and SDK timeout/cancellation mechanisms, not a guaranteed end-to-end service latency.

### 4.5 Validated tool registry

The registry defines allowed operations, including:

| Tool | Responsibility |
| --- | --- |
| `geocode_place` | Resolve a place through verified provider data |
| `search_nearby_places` | Find places within a supported category |
| `estimate_stop_duration` | Use a valid user duration or an application estimate |
| `compute_route` | Obtain route geometry and travel estimates |
| `save_trip` | Guarded persistence operation requiring confirmation and session context |

The registry validates tool names and arguments before execution. The model cannot execute arbitrary SQL or arbitrary external URLs via this interface. Normal journey planning uses the backend-controlled sequence; this is not unrestricted autonomous model tool execution.

### 4.6 Deterministic constraint engine

The engine evaluates travel duration, stop durations, hard or soft time limits and estimated overruns.

**Estimated total journey time = routing-provider travel time + sum of stop durations.**

Stop durations are user-specified or application estimates. The engine may identify conflicts and present suggestions, but does not silently remove required stops or change the user's requirements. Comprehensive route optimization and traffic-aware scheduling remain outside the current prototype scope.

### 4.7 Geographic services

Geoapify resolves addresses and named places and searches supported point-of-interest categories. Candidate normalization, geographic context and entity classification help distinguish ambiguous results (for example, a museum and a bus stop sharing the same name). When a unique match cannot be established, the application requests clarification rather than guessing.

OpenRouteService returns route geometry, distance, travel time and journey segments. Coordinates passed to the routing provider come from validated inputs and verified place resolution.

### 4.8 Persistence

Trip services and repositories use PostgreSQL to persist confirmed journey snapshots, ordered stops, idempotency keys and session associations.

Users can retrieve and delete their own saved journeys. Repeated submission of the same idempotency key is handled without creating a duplicate record; separate intentional trips may have identical destinations.

The implemented prototype uses anonymous browser sessions, not a complete registered-user login system.

## 5. User story and end-to-end process flow

### US-001 — Intelligent multi-stop journey

> As a driver, I want to travel from Memorial University to Avalon Mall, stop for gas for five minutes, and grab coffee if possible, so that I can arrive within 30 minutes.

**Acceptance criteria**

- The application extracts the destination, stops, required/optional status and hard time limit.
- The starting location must be valid before planning.
- Actual destination and stops are verified through mapping providers.
- Requested stop order is preserved.
- The application displays route geometry, distance and estimated duration.
- The constraint engine reports feasibility or explains conflicts.
- Saving must be an explicit user action.
- AI failure offers conventional planning; no fictional route is returned when mapping fails.

```mermaid
flowchart TD
    A["Select origin and enter travel request"] --> B["Validate request and origin"]
    B --> C["Extract and validate Gemini intent"]
    C --> D{"Intent ready?"}
    D -->|"Missing or unclear information"| F["Ask user to clarify"]
    F --> A
    D -->|"Yes"| G["Geocode Avalon Mall"]
    G --> H{"Unique verified location?"}
    H -->|"No"| I["Return candidates or not-found message"]
    I --> A
    H -->|"Yes"| J["Resolve required gas stop"]
    J --> K["Resolve optional coffee stop"]
    K --> L["Compute verified multi-stop route"]
    L --> M["Sum travel and stop durations"]
    M --> N{"Hard time limit satisfied?"}
    N -->|"Yes"| O["Display route, itinerary and estimate"]
    N -->|"No"| P["Display constraint conflict and suggestions"]
    P --> Q["Await user decision"]
    Q -->|"Revise request"| A
    O --> R{"User confirms saving?"}
    R -->|"Yes"| S["Persist trip in PostgreSQL"]
    R -->|"No"| T["Leave proposal unsaved"]

    classDef process fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef decision fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef notice fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A,B,C,G,J,K,L,M process
    class D,H,N,R decision
    class O,S,T good
    class F,I,P,Q notice
```

This is the normal user-story flow. Provider failures and unavailable stops may terminate the planning attempt with an error or clarification response instead of proceeding to route calculation.

### Example intent

```json
{
  "status": "ready",
  "destination": "Avalon Mall",
  "stops": [
    {
      "type": "nearby",
      "query": null,
      "category": "gas",
      "durationMinutes": 5,
      "required": true
    },
    {
      "type": "nearby",
      "query": null,
      "category": "coffee",
      "durationMinutes": null,
      "required": false
    }
  ],
  "constraints": {
    "maxTotalMinutes": 30,
    "deadlineType": "hard",
    "preserveStopOrder": true
  },
  "profile": "driving-car",
  "clarificationQuestion": null
}
```

### Example calculation

A previously successful live planning request with this destination and stop intent returned a North Atlantic fuel stop and a Tim Hortons coffee stop. The following values illustrate the calculation using that recorded response; the origin of that test is not asserted to be the exact Memorial University origin in the user story.

| Component | Recorded estimate |
| --- | ---: |
| Routing-provider travel time | 9.14 minutes |
| Fuel stop (user-specified) | 5 minutes |
| Coffee stop (application estimate) | 10 minutes |
| Total estimated journey time | 24.14 minutes |
| Hard time limit | 30 minutes |
| Estimated time buffer | 5.86 minutes |
| Evaluation | Satisfied |

These values are not fixed demo outputs. Live place choices and route durations vary with the starting location, provider response and availability.

## 6. Request interaction sequence

```mermaid
sequenceDiagram
    actor U as User
    participant F as React
    participant A as Express API
    participant P as AI Planner
    participant G as Gemini Adapter
    participant T as Tool Registry
    participant M as Mapping Providers
    participant C as Constraint Engine

    U->>F: Enter origin and request
    F->>A: Submit AI plan request
    A->>A: Validate input
    A->>P: Plan journey
    P->>G: Extract structured intent
    G-->>P: Validated plan or error

    alt AI unavailable
        P-->>A: Manual fallback with original request
        A-->>F: Fallback response
    else Clarification required
        P-->>A: Clarification response
        A-->>F: Ask for additional information
    else Ready intent
        P->>T: Resolve destination and stops
        T->>M: Verified geocoding and nearby searches
        M-->>T: Candidate results
        T-->>P: Tool results
        P->>T: Compute route
        T->>M: Coordinate-based routing
        M-->>T: Route and duration
        T-->>P: Verified route
        P->>C: Evaluate time constraints
        C-->>P: Feasibility evaluation
        P-->>A: Journey response
        A-->>F: Route and evaluation
    end

    F-->>U: Display journey or recovery message
```

Persistence is a separate operation after the user confirms saving.

## 7. AI reliability and fallback

```mermaid
flowchart TD
    A["Validated travel request"] --> B["Primary Gemini attempt"]
    B --> C{"Valid response within budget?"}
    C -->|"Yes"| H["Accept validated trip intent"]
    C -->|"No"| D{"Retryable error and time remaining?"}
    D -->|"Yes"| E["Fallback model attempt"]
    E --> F{"Valid response within remaining budget?"}
    F -->|"Yes"| H
    D -->|"No"| G["Return conventional address-entry fallback"]
    F -->|"No"| G
    H --> I["Execute approved deterministic tools"]
    I --> J{"Required provider results valid?"}
    J -->|"Yes"| K["Evaluate and present journey"]
    J -->|"No"| L["Return clarification or provider error"]
    L --> M["Do not fabricate route"]

    classDef decision fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef recovery fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class C,D,F,J decision
    class H,K good
    class E,G,L,M recovery
```

The adapter bounds model attempts using a shared AI time budget. The fallback model does not receive an independent unlimited timeout. Valid results arriving after the budget are rejected.

Live provider errors can still occur. For example, temporary Gemini overload and mapping/DNS failures were encountered during development. Controlled deterministic tests verify fallback logic independently of those network conditions.

## 8. Live navigation and route recalculation

### US-002 — Recover from route deviation

> As a driver, I want the application to notice when I leave the planned route and update my remaining journey without losing my destination.

```mermaid
flowchart TD
    A["Start live navigation"] --> B["Receive location reading"]
    B --> C{"Reported accuracy acceptable?"}
    C -->|"No"| D["Show GPS accuracy warning"]
    D --> B
    C -->|"Yes"| E["Measure distance from planned route"]
    E --> F{"Deviation exceeds threshold?"}
    F -->|"No"| G["Update progress and remaining estimates"]
    G --> B
    F -->|"Yes"| H["Check repeated readings and cooldown"]
    H --> I{"Recalculation allowed?"}
    I -->|"No"| B
    I -->|"Yes"| J["Calculate remaining route"]
    J --> K{"Routing successful?"}
    K -->|"Yes"| L["Update geometry and latest route estimate"]
    K -->|"No"| M["Retain previous route and show warning"]
    L --> B
    M --> B
```

The application filters uncertain location readings; a reported accuracy of 50 metres is the prototype's maximum accepted accuracy. Repeated off-route readings and a cooldown reduce unnecessary recalculations. A recalculated journey preserves the destination and remaining route points instead of making an unconfirmed material itinerary change.

Successful route recalculation, ETA recovery and provider-failure recovery were validated using development GPS simulation. The simulation banner distinguishes simulated movement from actual GPS. An actual road-driving test has not been established by this evidence.

See the LIVE-002 screenshots in [evidence](evidence/) for the successful simulated recovery sequence.

## 9. Database architecture

```mermaid
erDiagram
    USERS o|--o{ SESSIONS : associates
    USERS ||--o{ PREFERENCES : defines
    SESSIONS ||--o{ TRIPS : contains
    TRIPS ||--o{ STOPS : includes
    SESSIONS o|--o{ EVALUATION_EVENTS : associates
```

The six-table schema includes users, sessions, trips, stops, preferences and evaluation_events. UUID primary keys, foreign keys, check constraints, uniqueness constraints, indexes and timestamp columns support relational integrity.

The functional persistence flow uses anonymous sessions, trips and ordered stops. The existence of user, preference and evaluation-event tables does not establish complete registered-user management, personalized preference features or a database-backed evaluation dashboard.

Schema and migration:

- [Initial schema](../database/schema.sql)
- [Trip snapshot migration](../database/migrations/002_trip_snapshot.sql)

### Database Implementation Scope

The database schema contains six tables, of which three
are actively used in the current prototype.

| Table | Implementation status |
| --- | --- |
| sessions | Active — session management |
| trips | Active — journey persistence |
| stops | Active — ordered journey stops |
| users | Reserved for future user authentication |
| preferences | Reserved for future personalization |
| evaluation_events | Reserved for future persistent evaluation logging |

The current application uses anonymous browser sessions
for trip ownership and stores automated evaluation results
in JSON reports.

The remaining tables provide a foundation for future
functional extensions.

## 10. Trust boundaries and privacy

| Boundary | Control |
| --- | --- |
| Browser to API | Request schema validation; session context; rate limiting |
| AI output to backend | Structured schema validation and allowlisted tools |
| Tool arguments | Operation-specific argument validation |
| Provider data to business logic | Response normalization and validation |
| Persistence | Parameterized queries and session-scoped ownership checks |
| Secrets | Backend environment variables; actual environment files excluded from Git |
| GPS readings | Accuracy filtering; no continuous movement history persisted by default |

The model and external place descriptions are treated as untrusted data, not privileged application instructions. Only approved backend operations are exposed to the orchestration flow.

See [Security and Privacy](security-privacy.md) for limitations, retention and deletion details.

## 11. Evaluation and continuous integration

Evaluation is a separate quality-assurance workflow, not a required runtime dependency of normal navigation requests.

```mermaid
flowchart TD
    A["Developer pushes code or opens pull request"] --> CI["GitHub Actions"]
    CI --> B["Backend: npm ci and npm test"]
    CI --> F["Frontend: npm ci and npm run build"]
    B --> C["10 orchestration + 10 security + 8 advanced tests"]
    C --> D["Deterministic evaluation JSON and pass/fail"]
    F --> E["Production build result"]

    G["Developer runs live integration locally"] --> H["Real AI, mapping, REST and database tests"]
    H --> I["Integration JSON and pass/fail"]
```

Each deterministic test uses controlled dependencies and assertions so that business logic can be tested without external API availability. Live integration tests run separately against actual providers and the local application environment.

Recorded evidence:

- 28/28 deterministic regression cases passed with zero external API calls.
- A local deterministic regression run completed in 662 ms.
- Seven live integration suites passed in a successful run; earlier provider-dependent runs were not consistently successful.
- Frontend production build succeeded.
- GitHub Actions workflow #1 for commit 5dd9127 succeeded: both jobs passed in a total of 24 seconds.

These are observed execution results, not guarantees of universal AI accuracy, fixed latency or production service availability.

See [Evaluation Results](evaluation-results.md) for the complete test cases and metric definitions.

## 12. Architecture decisions

| Decision | Rationale and trade-off |
| --- | --- |
| Modular monorepo | Simplifies review and setup; separates responsibilities without imposing microservice operations |
| Structured AI intent | Prevents free-form model text from becoming executable instructions; may require clarification |
| Deterministic business logic | Produces testable time calculations and verified routing; does not provide full optimization |
| Dedicated provider adapters | Isolates external API logic; still depends on provider quality and availability |
| Dependency injection | Enables predictable offline regression; live integration remains necessary |
| Anonymous session persistence | Supports history without mandatory account registration; not equivalent to a full identity platform |
| Explicit trip-save confirmation | Prevents automatic persistence; requires a deliberate user action |
| GPS quality and deviation thresholds | Reduces spurious reroutes; accuracy depends on device and environment |
| Separate regression and integration tests | Makes CI reliable without provider secrets; does not replace real-provider validation |
| Environment-based configuration | Keeps credentials out of source code; reviewers must obtain their own provider credentials |

## 13. Scope and limitations

The architecture reflects implemented and reported-tested prototype functionality, including AI/manual planning, verified location resolution, multi-stop routing, constraint evaluation, fallback, session history, simulated GPS rerouting and continuous integration.

It does not claim production certification, comprehensive traffic-aware optimization, registered-user accounts, exhaustive prompt-injection resistance, universal AI accuracy or full real-world driving validation. Model costs were not independently measured. External provider data and travel estimates are subject to change.

## 14. Related documentation

- [Project README](../README.md)
- [AI design](ai-design.md)
- [API reference](api-reference.md)
- [Advanced capabilities](advanced-capabilities.md)
- [Evaluation results](evaluation-results.md)
- [Security and privacy](security-privacy.md)
- [Known limitations](known-limitations.md)
- [ADR-001: Mapping provider selection](mapping-provider-decision.md)
- [Provider validation](provider-validation.md)
- [AI assistance disclosure](ai-assistance.md)
