# NavPilot AI — System Architecture

## 1. Overview

NavPilot AI is an AI-powered navigation platform designed
to interpret natural-language travel requests, resolve
verified destinations, plan multi-stop journeys, validate
travel constraints and adapt to changing conditions.

The system follows a modular, layered architecture that
separates user interaction, AI reasoning, deterministic
business logic, external services and data persistence.

## 2. Architecture Diagram

The following diagram represents the target architecture.
Components are being implemented incrementally.

```mermaid
flowchart TD
    U[User] --> FE[React Frontend]
    GPS[Browser Geolocation] --> FE
    FE --> API[Express REST API]

    subgraph Backend
        API --> SEC[Security and Validation]
        SEC --> ORCH[AI Trip Orchestrator]
        ORCH <--> LLM[Model Adapter]
        ORCH --> TOOLS[Validated Tool Registry]
        TOOLS --> SOLVER[Constraint Solver]
        TOOLS --> MAP[Mapping Provider Adapter]
        TOOLS --> DATA[Data Access Layer]
        ORCH --> EVAL[Evaluation Service]
        EVAL --> DATA
    end

    LLM <--> AI[External AI Provider]
    MAP <--> GEO[Geocoding and Places API]
    MAP <--> ROUTE[Routing API]
    DATA <--> DB[(PostgreSQL)]
```

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Validation | Zod |
| Security | Helmet, CORS, Rate Limiting |
| Database Connectivity | node-postgres |
| AI Provider | Planned LLM integration |
| Mapping Provider | Leaflet, OpenStreetMap, Geoapify and openrouteservice |
| Version Control | Git and GitHub |

## 4. Component Responsibilities

### Frontend

- Natural-language trip input.
- Browser location permission handling.
- Manual starting address input.
- Interactive map and route visualization.
- Trip confirmation and history controls.
- Clear error and fallback messages.

### Backend API

- RESTful request handling.
- Input validation.
- Session management and authorization.
- Rate limiting.
- Coordination of AI and mapping services.
- Database access.

### AI Trip Orchestrator

- Extract structured travel intent.
- Identify ambiguous or missing information.
- Select permitted backend tools.
- Validate tool arguments.
- Manage bounded retries and timeouts.
- Request confirmation before material changes.

### Constraint Solver

- Evaluate arrival deadlines.
- Validate required stop ordering.
- Calculate total journey duration.
- Identify infeasible constraints.
- Compare verified route alternatives.

### Mapping Provider Adapter

- Resolve verified places and addresses.
- Search for intermediate destinations.
- Calculate multi-stop routes.
- Retrieve distance and travel-time estimates.
- Support route recalculation.

### Data Access Layer

- Manage PostgreSQL connections.
- Execute parameterized queries.
- Store confirmed trip information.
- Manage user preferences and evaluation events.
- Enforce ownership and deletion controls.

## 5. Planned Request Flow

1. User submits a natural-language travel request.
2. Backend validates the request.
3. AI extracts a structured trip intent.
4. Missing or ambiguous information is clarified.
5. Validated tools resolve actual locations.
6. Mapping provider calculates candidate routes.
7. Deterministic logic evaluates constraints.
8. Frontend presents the proposed journey.
9. User confirms the plan.
10. Confirmed trip information is persisted.

## 6. Database Design

The PostgreSQL schema contains six tables:

- users
- sessions
- trips
- stops
- preferences
- evaluation_events

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : owns
    USERS ||--o{ PREFERENCES : defines
    SESSIONS ||--o{ TRIPS : contains
    TRIPS ||--o{ STOPS : includes
    SESSIONS o|--o{ EVALUATION_EVENTS : generates
```

The schema uses UUID primary keys, foreign keys,
check constraints, unique constraints, indexes and
timezone-aware timestamps.

See database/schema.sql for the complete schema.

## 7. Trust Boundaries

The browser, user input, AI responses and external
provider responses are treated as untrusted inputs.

Privileged operations must be performed server-side.

The AI model must not execute arbitrary SQL,
unrestricted tools or arbitrary external URLs.

The backend validates model-proposed actions before
execution. Provider responses are validated before
being used in trip calculations.

## 8. Architecture Decisions

### Modular Monorepo

Frontend, backend, database, documentation and tests
are maintained in a single repository to simplify
development, review and reproducibility.

### Deterministic Planning

The AI model interprets user intent. Backend services
perform arithmetic, constraint validation and route
comparison using verified provider data.

### Provider Abstraction

AI and mapping services will be accessed through
adapters to reduce coupling to individual providers.

### Privacy by Design

Continuous GPS history will not be retained by default.
Stored trip information will be subject to user
ownership and deletion controls.

## 9. Current Implementation Status

Implemented or reported verified:

- React application shell.
- Browser location acquisition.
- Express backend.
- Database connection and health endpoint.
- PostgreSQL schema.
- Basic security headers and rate limiting.

Pending implementation and verification:

- Interactive map integration.
- Manual address resolution.
- Location-denial testing.
- AI orchestration and tool registry.
- Constraint solver.
- Session authentication and authorization.
- Live navigation and route recalculation.
- Trip history and deletion endpoints.
- Automated tests and evaluation.
- Retention and cleanup policies.

This document will be updated as implementation
progresses.

## Mapping Architecture Decision Record

See [ADR-001: Mapping Provider Selection](mapping-provider-decision.md)
for the provider selection rationale, baseline requirement
coverage, known limitations, risk mitigation and validation plan.
