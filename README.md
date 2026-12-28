# NavPilot AI

An intelligent, AI-powered navigation and journey-planning platform.

NavPilot AI interprets natural-language travel requests, resolves
verified locations, computes multi-stop routes, evaluates journey
constraints and supports location-aware route recalculation.

The application combines AI-based intent extraction with
deterministic backend services to reduce hallucination risks
and improve reliability.

## Quick Review

For a consolidated overview of requirement coverage,
implemented functionality, advanced AI capabilities,
test results and supporting evidence, start with the
following document:

[Reviewer Guide and Requirements Coverage](docs/reviewer-guide.md)

The guide provides direct links to technical documentation,
evaluation reports and relevant implementation evidence.

To follow or reproduce the recorded application demonstration,
see the [Video Demonstration Test Plan](docs/demo-test-plan.md),
which maps demonstration scenarios to baseline requirements,
advanced AI capabilities and supporting evidence.

## Video Demonstration

The recorded demonstration covers the baseline requirements,
advanced AI capabilities, system architecture, engineering
decisions, testing, and development reflection.

**Duration:** 24 minutes and 42 seconds

[Watch the NavPilot AI Product Demonstration](https://drive.google.com/file/d/1L3nbjhq1DddFF6N96uuHUv8vk-mFOWi3/view?usp=sharing)

### Video Navigation Guide

| Timestamp | Demonstration |
| --- | --- |
| 00:00 | Introduction, implementation summary and technology stack |
| 04:00 | BL-01 |
| 05:16 | BL-02 |
| 07:19 | BL-03 |
| 08:37 | BL-04 |
| 10:47 | BL-05 |
| 13:43 | BL-06 — Part 1 |
| 14:48 | BL-06 — Part 2 |
| 16:14 | BL-07 |
| 17:39 | BL-08 |
| 19:29 | Advanced A and I |
| 21:09 | System architecture and engineering decisions |
| 23:14 | Challenges, reflection and lessons learned |

For detailed acceptance scenarios and supporting evidence, see:

- [Reviewer Guide and Requirements Coverage](docs/reviewer-guide.md)
- [Video Demonstration Test Plan](docs/demo-test-plan.md)
- [Evaluation Results](docs/evaluation-results.md)

## 1. Core Features

- Natural-language journey planning.
- Browser geolocation and permission handling.
- Manual starting address and destination entry.
- Verified geocoding and nearby place discovery.
- Location ambiguity detection and user clarification.
- Single-destination and multi-stop route planning.
- Interactive map visualization.
- Estimated travel distance and duration.
- Hard and soft travel constraint evaluation.
- GPS-based navigation progress.
- Route deviation detection and automatic recalculation.
- Session-scoped trip saving, history and deletion.
- Conventional navigation fallback during AI failure.

## 2. Selected Advanced Features

### Advanced A — AI Agent and Tool Orchestration

- Structured AI-generated trip intents.
- Schema-based validation using Zod.
- Server-controlled tool execution.
- Tool and argument allowlisting.
- Multi-step journey orchestration.
- Primary and fallback AI models.
- Bounded retry and shared timeout management.
- Explicit confirmation before saving a journey.
- Deterministic constraint evaluation.

### Advanced I — Evaluation and Regression Testing

- 28 deterministic test scenarios.
- Mock-based dependency injection.
- Live integration testing.
- Automated JSON evaluation reports.
- AI security and validation tests.
- Execution-time measurements.
- GitHub Actions regression testing.
- Frontend production build validation.

Additional constraint-aware planning and security capabilities
are implemented within the prototype's supported scope.

## 3. Technology Stack

| Component | Technology |
| --- | --- |
| Frontend | React 19, Vite 8 |
| Styling | Tailwind CSS |
| Map visualization | Leaflet, React Leaflet |
| Map data | OpenStreetMap |
| Backend | Node.js 24, Express 5 |
| Validation | Zod 4 |
| Database | PostgreSQL |
| Database connectivity | node-postgres |
| AI provider | Google Gemini |
| AI SDK | Google Gen AI SDK |
| Geocoding and places | Geoapify |
| Route computation | OpenRouteService |
| Security middleware | Helmet, CORS, express-rate-limit |
| Testing | Node.js assertions and mock dependencies |
| Continuous integration | GitHub Actions |
| Version control | Git and GitHub |

## 4. Project Structure

```text
ai-navigation-platform/
├── .github/
│   └── workflows/
│       └── regression.yml
├── backend/
│   ├── scripts/
│   ├── src/
│   │   ├── ai/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── services/
│   ├── .env.example
│   └── package.json
├── database/
│   ├── migrations/
│   └── schema.sql
├── docs/
│   └── evidence/
└── README.md
```

## 5. Local Installation

### Prerequisites

- Node.js 24
- npm
- PostgreSQL
- Git
- Internet connectivity for live provider requests

The application requires API credentials from:

- Google Gemini
- Geoapify
- OpenRouteService

External service availability, usage limits and pricing are
subject to the respective providers.

### Step 1 — Clone the Repository

```bash
git clone https://github.com/priyankaaust/ai-navigation-platform.git

cd ai-navigation-platform
```

For a private repository, authorized GitHub access is required.

### Step 2 — Configure PostgreSQL

Create a PostgreSQL database named `navigation_db` and a
database user named `navigation_user`.

For a new local PostgreSQL installation on Ubuntu:

```bash
sudo -u postgres psql
```

Execute:

```sql
CREATE ROLE navigation_user WITH LOGIN;
\password navigation_user

CREATE DATABASE navigation_db OWNER navigation_user;
```

Exit PostgreSQL:

```sql
\q
```

Skip the creation commands if the database and role already exist.

Apply the schema from the repository root:

```bash
psql -h localhost -U navigation_user \
  -d navigation_db -v ON_ERROR_STOP=1 \
  -f database/schema.sql
```

Apply the trip snapshot migration:

```bash
psql -h localhost -U navigation_user \
  -d navigation_db -v ON_ERROR_STOP=1 \
  -f database/migrations/002_trip_snapshot.sql
```

Review migration status before reapplying migrations to an
existing database.

### Step 3 — Configure the Backend

```bash
cd backend

npm ci

cp .env.example .env
```

Configure the database password and provider API credentials
in the new `.env` file.

The example configuration includes:

```dotenv
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=navigation_db
DB_USER=navigation_user
DB_PASSWORD=your_database_password

GEOAPIFY_API_KEY=your_geoapify_api_key
ORS_API_KEY=your_ors_api_key
GEMINI_API_KEY=your_gemini_api_key

GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
```

Replace all credential placeholders with valid credentials.

Start the backend:

```bash
npm run dev
```

Backend URL:

http://localhost:5000

Health endpoint:

http://localhost:5000/api/health

### Step 4 — Configure the Frontend

Open another terminal from the repository root:

```bash
cd frontend

npm ci

cp .env.example .env

npm run dev
```

Open:

http://localhost:5173

## 6. Acceptance Scenarios

### Acceptance Scenario Coverage

| Acceptance Scenario | Implemented Functionality | Verification Status |
| --- | --- | --- |
| Ambiguous request | Verified location candidates and user clarification | Passed — UI and API testing |
| Constraint conflict | Deterministic hard and soft constraint evaluation | Passed — UI and automated testing |
| Untrusted place content | Tool allowlisting and prompt-injection resistance | Passed — controlled automated testing |
| Provider/model outage | Bounded model fallback, manual planning and graceful error handling | Passed — automated testing and provider failure observations |

Four assessment acceptance scenarios have been addressed
through functional testing and controlled automated evaluation.

Additional baseline capabilities, including multi-stop routing,
trip persistence, GPS progress and automatic route recalculation,
have also been verified.

GPS movement was validated using explicitly labelled simulation.

See the [Reviewer Guide and Requirements Coverage](docs/reviewer-guide.md)
for detailed requirement mapping and supporting evidence.

### Scenario 1 — AI Multi-Stop Journey

Use Memorial University as the starting location.

Enter:

> Take me to Avalon Mall. Stop for gas for five minutes
> and grab coffee if possible. I must arrive within 30 minutes.

Expected behaviour:

- Extract structured travel intent.
- Resolve verified locations.
- Search for suitable gas and coffee stops.
- Calculate the multi-stop route.
- Evaluate estimated total journey duration.
- Present the route and constraint evaluation.

### Scenario 2 — Impossible Time Constraint

Enter:

> Take me to Avalon Mall, stop for gas and coffee,
> and arrive within one minute.

Expected behaviour:

- Detect the infeasible time constraint.
- Explain the estimated journey duration.
- Request confirmation rather than silently changing
  the user's requirements.

### Scenario 3 — Location Ambiguity

Search for `The Rooms` in St. John's.

Expected behaviour:

- Identify distinct matching entities when the provider
  returns both museum and bus-stop results.
- Request user clarification.
- Use the confirmed location for routing.

### Scenario 4 — Live Navigation and Recalculation

Open the development application in GPS simulation mode:

http://localhost:5173/?simulateGps=1

Plan a manual journey from Memorial University to Avalon Mall
and start live navigation.

In the browser developer console, execute individually:

```javascript
navTest.onRoute(0)
navTest.onRoute(0.5)
```

Then inject two off-route readings, observing the application
between commands:

```javascript
navTest.offRoute()
navTest.offRoute()
```

Expected behaviour:

- Accept accurate simulated location readings.
- Update remaining journey distance and time.
- Detect route deviation.
- Recalculate the remaining route.
- Preserve the previous route if recalculation fails.

GPS simulation is for development and demonstration purposes.
It does not represent actual movement.

## 7. Testing

### Deterministic Regression Testing

```bash
cd backend
npm test
```

This executes the AI orchestration, security and advanced
evaluation suites without external API calls.

The evaluation report is generated at:

`docs/evaluation-results.generated.json`

### Live Integration Testing

Ensure PostgreSQL, the backend server and provider
credentials are available.

```bash
cd backend
npm run test:integration
```

Live tests depend on external provider availability and
network conditions.

### Frontend Production Build

```bash
cd frontend
npm run build
```

### Continuous Integration

GitHub Actions automatically runs:

- Backend deterministic regression tests.
- Frontend production build validation.

The workflow is defined in:

`.github/workflows/regression.yml`

## 8. Evaluation Summary

| Evaluation category | Verified result |
| --- | --- |
| AI orchestration | 10/10 passed |
| AI security and validation | 10/10 passed |
| Advanced AI evaluation | 8/8 passed |
| Total deterministic tests | 28/28 passed |
| External API calls in deterministic tests | 0 |
| Live integration suites | 7/7 in a successful run |
| Frontend production build | Passed |
| GitHub Actions jobs | 2/2 passed |

These results represent the defined test scenarios.
They do not establish universal AI accuracy or production
readiness.

## 9. Security and Privacy

- API credentials are maintained in backend environment files.
- Actual environment files are excluded from version control.
- REST inputs and AI-generated plans are validated.
- AI tool execution is restricted to approved operations.
- Database operations use parameterized queries.
- Trip history is associated with anonymous browser sessions.
- Trip deletion and session ownership are enforced.
- Continuous GPS movement history is not persisted by default.

See [Security and Privacy](docs/security-privacy.md)
for additional details and limitations.

## 10. Known Limitations

- Routes and ETAs are estimates supplied by external services.
- Live traffic integration is not implemented.
- Actual arrival times are not guaranteed.
- GPS quality depends on the user's device and environment.
- Route deviation and recalculation were validated using
  simulated GPS movement.
- External provider outages may prevent route calculation.
- Natural-language interpretation can require clarification.
- Monetary AI cost has not been independently measured.
- The application is an assessment prototype, not a
  certified production navigation system.

## 11. Technical Documentation

- [System Architecture](docs/architecture.md)
- [AI Design](docs/ai-design.md)
- [API Reference](docs/api-reference.md)
- [Advanced Capabilities](docs/advanced-capabilities.md)
- [Evaluation Results](docs/evaluation-results.md)
- [Security and Privacy](docs/security-privacy.md)
- [Known Limitations](docs/known-limitations.md)
- [Mapping Provider Decision](docs/mapping-provider-decision.md)
- [Provider Validation](docs/provider-validation.md)
- [Development Log](docs/development-log.md)
- [AI Assistance Disclosure](docs/ai-assistance.md)
- [Video Demonstration Test Plan](docs/demo-test-plan.md)

## 12. Development Contributions and AI Assistance

NavPilot AI was developed using an AI-assisted software
engineering approach, combining hands-on implementation
with AI-enhanced productivity.

The developer contributed to:

- Requirements analysis and application logic development.
- Cost-conscious technology and API selection.
- Code development, modification and system integration.
- Evaluation of architectural and implementation decisions.
- Evidence-driven debugging and technical problem-solving.
- Functional, integration, security and regression testing.
- Version control and continuous integration.

ChatGPT was used to accelerate development through design
discussions, code and test generation, troubleshooting,
alternative solution exploration and documentation.

AI assistance was used to enhance productivity while
maintaining developer involvement, engineering judgment,
and functional verification.

See [AI Assistance Disclosure](docs/ai-assistance.md).

## 13. Development Status

Functional prototype implemented with the selected Advanced A
and Advanced I capabilities.

Deterministic regression tests, live integration tests,
frontend production builds and automated continuous
integration have been successfully executed.

Developed for educational and technical assessment purposes.