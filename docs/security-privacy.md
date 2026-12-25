# NavPilot AI — Security and Privacy

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform

**Scope:** AI-powered navigation, secure tool orchestration,
privacy-aware trip persistence, and automated evaluation.

## 1. Security objectives

NavPilot AI processes natural-language journey requests, geographic coordinates, external mapping results and saved trip information. These data can reveal personal travel patterns. The design therefore limits privileged operations to the backend, treats all external inputs as untrusted, and provides user control over stored journeys.

The principal objectives are:

- Keep provider credentials and privileged operations on the server.
- Validate incoming requests, AI outputs, tool arguments and provider responses.
- Prevent arbitrary model-directed SQL, URL requests and unrestricted tool execution.
- Require user confirmation before persisting a proposed journey.
- Associate saved journeys with their owning anonymous session.
- Minimize retention of precise location data and provide history deletion.
- Fail safely when the AI or mapping providers are unavailable.
- Avoid exposing sensitive request contents and credentials in diagnostic records.

This document describes prototype controls and the evidence reported during development. It does not constitute a production security audit, certification, or claim of exhaustive resistance to attacks. Exact cookie attributes, database grants and deployment configuration must be checked against the final source and environment before production release.

## 2. Trust boundaries

```mermaid
flowchart TB
    U["User and browser"] -->|"Untrusted text, coordinates and requests"| API["Express REST API"]
    GPS["Browser geolocation"] --> U
    API --> MW["Validation, security headers, rate limits and session context"]
    MW --> PLAN["Server-controlled trip planner"]
    PLAN -->|"Travel request"| AI["External Gemini API"]
    AI -->|"Untrusted structured response"| Z["JSON parsing and Zod validation"]
    Z --> TOOLS["Allow-listed tools and argument validation"]
    TOOLS --> MAP["Geoapify and OpenRouteService"]
    MAP -->|"Untrusted place and route data"| VERIFY["Provider response validation"]
    VERIFY --> LOGIC["Deterministic business logic"]
    LOGIC --> U
    U -->|"Explicit save or delete action"| API
    MW --> OWN["Session ownership and confirmation checks"]
    OWN --> REPO["Parameterized persistence operations"]
    REPO --> DB[("PostgreSQL")]

    classDef external fill:#ffedd5,stroke:#ea580c,color:#7c2d12
    classDef guard fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef data fill:#dcfce7,stroke:#16a34a,color:#14532d
    class U,GPS,AI,MAP external
    class API,MW,Z,TOOLS,VERIFY,OWN,LOGIC guard
    class REPO,DB data
```

| Boundary | Untrusted input | Protection |
| --- | --- | --- |
| Browser to API | GPS, addresses, natural-language requests, IDs | Request validation and rate limiting |
| External AI to backend | Generated JSON and intent fields | Structured schema and independent Zod validation |
| Tool dispatcher | Tool names and arguments | Explicit allow-list and argument schemas |
| Mapping provider to backend | Place descriptions, coordinates, categories and route estimates | Normalization, response checks and clarification |
| API to persistence | Trip IDs, save requests and session context | Session-scoped authorization, parameterized queries and confirmation |
| Source control and CI | Source code, logs, screenshots and configuration | Private environment files, placeholder examples and evidence review |

The model is not trusted to decide authorization, generate authoritative coordinates, compute journey durations, or execute database statements. Provider-returned descriptions are data rather than instructions.

## 3. API and input security

### 3.1 Request protection

The Express backend uses the following controls, established in the local implementation:

| Control | Purpose | Reported configuration or evidence |
| --- | --- | --- |
| Helmet | Apply HTTP security headers | Enabled in Express |
| CORS | Limit permitted browser origins | Configured using FRONTEND_URL; development default http://localhost:5173 |
| JSON body limit | Limit oversized JSON requests | 100 KB in the supplied server configuration |
| Rate limiting | Reduce repeated requests and provider consumption | 100 requests per 15 minutes for /api in the supplied configuration |
| Zod | Validate request structure and values | Navigation and AI REST validation tests passed |
| Error middleware | Normalize application and provider errors | Seven error-handling cases passed |
| Local server binding | Restrict development server exposure | 127.0.0.1 in the supplied server configuration |

CORS does not replace authorization, and rate limiting does not guarantee protection against distributed abuse. Header values, rate-limit settings and proxy behavior must be verified if deployment changes.

### 3.2 Validation rules

The application validates:

- Geographic latitude and longitude ranges.
- Non-empty destination and travel-request values.
- Expected request fields and supported nearby categories.
- Location constraint indexes and user-confirmed place IDs.
- Structured AI output and tool arguments.
- Supported travel profiles, deadline consistency and visit durations.
- Mapping-provider values before they are used in journey calculations.

Invalid coordinates, empty requests, unsupported categories, unexpected fields and invalid category mappings were exercised in the reported tests. Validation errors are returned without performing the rejected action.

A representative validation response:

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

### 3.3 Error handling and availability

| Situation | Observed or defined application response |
| --- | --- |
| Invalid request or malformed JSON | HTTP 400 |
| Oversized request | HTTP 413 |
| Mapping provider failure | HTTP 502 |
| Provider unavailable | HTTP 503 |
| Provider timeout | HTTP 504 |
| Unexpected internal failure | HTTP 500 with a generic client-facing error |
| AI unavailable after eligible attempts | Manual-planning fallback with original request preserved |
| Route recalculation fails | Previous route retained and failure indicated |

Error responses avoid exposing internal stack traces in the reported middleware tests and snippets. A systematic audit of all exception paths and dependency error messages remains a production verification task.

## 4. AI-specific security controls

### 4.1 Structured output validation

Gemini is used to extract travel intent rather than generate geographic facts. The response must be parseable JSON and satisfy the trip-plan schema before it can influence the planner.

The independent Zod layer rejects unexpected fields, including unsupported AI-generated coordinates, inconsistent deadlines and unsupported place categories. The schema limits the available data structure but does not guarantee that the model always understands the user correctly.

Relevant files:

- [Gemini adapter](../backend/src/ai/gemini.adapter.js)
- [System prompt](../backend/src/ai/prompts.js)
- [Trip intent schema](../backend/src/ai/trip-plan.schema.js)
- [AI planner service](../backend/src/services/ai-planner.service.js)

### 4.2 Tool allow-list and least privilege

The backend exposes a limited registry of approved operations.

| Tool | Allowed purpose | Security boundary |
| --- | --- | --- |
| geocode_place | Resolve verified places | Validated location query and geographic context |
| search_nearby_places | Retrieve nearby candidates | Supported category and validated arguments |
| estimate_stop_duration | Estimate visit duration | Valid non-negative duration and supported input |
| compute_route | Obtain provider-calculated route | Validated coordinates and routing profile |
| save_trip | Persist a confirmed journey | Authorized session context, validated arguments and confirmation |

The normal planner executes a backend-controlled sequence. The registry rejects unknown tool names, inherited object properties and unexpected arguments. The AI cannot invoke arbitrary SQL or arbitrary external URLs through these tools.

The save operation is guarded. Generating a journey does not automatically commit it to storage. The user must choose to save it.

See [Tool registry](../backend/src/ai/tool-registry.js).

### 4.3 Prompt-injection resistance

Both direct user input and indirect content such as place descriptions are untrusted.

Consider a location description that includes text instructing the application to ignore its original instructions and perform an unauthorized operation. This text may form part of a provider result, but it must not gain the authority of a system prompt or privileged tool invocation.

```mermaid
flowchart TD
    A["Untrusted provider place description"] --> B["Treat as location data"]
    B --> C["Validate geographic result"]
    C --> D{"Requested operation approved?"}
    D -->|"No"| E["Reject unauthorized action"]
    D -->|"Yes"| F["Validate tool arguments and context"]
    F --> G["Execute authorized server operation"]
    G --> H["Return verified result"]
```

A deterministic advanced test exercises untrusted place instructions and confirms that the expected tool sequence remains controlled. Separate registry tests reject unauthorized SQL and URL tool names, inherited properties and unexpected tool arguments.

This is evidence of resistance at the application boundary in the defined scenarios. It is not a guarantee against every possible prompt-injection technique, model attack or future integration. A larger adversarial evaluation using live model responses is recommended before a production deployment.

### 4.4 Hallucination and material-change prevention

- Place IDs and coordinates are obtained from validated user inputs or geographic providers, not accepted as model-created facts.
- Ambiguous places require clarification or candidate confirmation.
- Route distance, geometry and travel duration come from the routing provider.
- Visit durations are supplied by the user or labeled as application estimates.
- The constraint engine performs time arithmetic rather than delegating it to Gemini.
- Hard constraints and required stops are not silently removed to make a journey feasible.
- Failed mapping operations do not produce an invented route.
- Saving a trip requires explicit confirmation.

### 4.5 Timeouts and bounded fallback

The Gemini adapter applies a shared AI-generation budget targeting 10 seconds and eligible fallback to a configured secondary model. Tests cover successful fallback within the budget, exhaustion of the budget, and rejection of a late model response.

The AI budget applies to generation attempts, not the overall mapping and route-computation duration. The application must not claim guaranteed end-to-end completion within ten seconds.

When no eligible model response succeeds, the original request is retained for conventional address entry. This reduces the impact of third-party AI outages without bypassing validation.

## 5. Authentication, authorization and persistence

### 5.1 Authentication assumptions

The prototype uses anonymous browser sessions. A session permits a browser to access its associated trip history without requiring personal account registration.

The database contains a users table and a nullable user association for sessions, but a complete registered-user login, password management, MFA or cross-device identity system is not implemented.

Session possession is the basis for history access in the prototype. Anyone able to obtain a valid session credential could potentially impersonate that session. Session identifiers therefore require protection and must not be published in screenshots, logs or documentation.

The application uses cookie-parsing middleware. Cookie attributes (HttpOnly, SameSite, Secure as appropriate for HTTPS), session generation and expiry enforcement should be reviewed against the final middleware source. Cookie-based state-changing requests also require an appropriate CSRF strategy before public deployment; CORS alone is not proof of CSRF protection.

### 5.2 Session-scoped history and ownership

```mermaid
sequenceDiagram
    actor U as Browser session A
    participant API as Express API
    participant S as Session context
    participant R as Trip repository
    participant DB as PostgreSQL

    U->>API: Request saved trip
    API->>S: Resolve session context
    S-->>API: Authorized session A
    API->>R: Retrieve trip for session A
    R->>DB: Query by trip and owning session
    DB-->>R: Matching record or no match
    alt Owned by session A
        R-->>API: Authorized trip
        API-->>U: Return trip snapshot
    else Other session or missing trip
        R-->>API: No authorized record
        API-->>U: Reject access
    end
```

Ownership is enforced server-side rather than by trusting a browser's displayed history or a client-supplied trip ID alone.

Reported database tests verify:

- Authorized trip retrieval.
- Unauthorized read prevention.
- Unauthorized deletion prevention.
- Authorized deletion.
- Cascade deletion of associated stops.
- Transaction rollback.
- Duplicate-save prevention for reused idempotency keys.

A trip saved by one anonymous session must not be readable or removable by a different session.

### 5.3 Idempotency and transaction integrity

An idempotency key identifies a save operation within a session. The original schema defines uniqueness on the pair (session_id, idempotency_key), allowing a repeated request with the same key to avoid creating another record.

Idempotency is not a rule that permanently prohibits the same destination or route. Two intentionally saved journeys can share a destination while having different stops, constraints or travel times. Each separately intended save must be distinguished from a retry of the same mutation.

Trip and stop persistence is transactional. The repository tests demonstrate rollback when an operation fails, as well as retention of the correct ordered stops.

### 5.4 Database security

PostgreSQL provides relational integrity through UUID keys, foreign keys, check constraints and uniqueness constraints. Application queries are designed to be parameterized, with authorization enforced using session ownership.

The database is accessed by the backend through node-postgres rather than directly by the browser or the AI provider.

A dedicated navigation_user account was observed in the development database. That alone does not establish least-privilege grants. For production, separate schema migration privileges from runtime privileges, review table grants and restrict direct network access to the database.

Schema references:

- [Base schema](../database/schema.sql)
- [Trip snapshot migration](../database/migrations/002_trip_snapshot.sql)

## 6. Privacy and data handling

### 6.1 Data inventory

| Data | Purpose | Handling and retention |
| --- | --- | --- |
| Natural-language travel request | Interpret destination, stops and constraints | Processed for planning; may be sent to Gemini. Original request may be returned during fallback. Avoid entering unnecessary personal information. |
| Starting address or GPS coordinates | Resolve journey origin and calculate route | Used by the browser/backend and relevant geographic providers. Saved trip snapshots may include origin-related information. |
| Live GPS readings | Estimate route progress and detect deviation | Used during active navigation. Continuous GPS trail storage is not part of the intended prototype design. |
| Destination and ordered stops | Calculate and display journey | Persisted as part of an explicitly saved journey. |
| Route geometry, distance and time estimates | Display route and reopen a historical journey | May be retained in the saved trip snapshot; historical estimates are not live traffic data. |
| Session identifier | Associate saved journeys with the browser | Session credential and database association require protection. The base schema defaults session expiry to 24 hours. |
| Trip constraints | Evaluate feasibility and retain trip context | May be included in saved trips. |
| Tool trace and AI metadata | Debug and evaluate the workflow | Tool names, statuses, model, timing and token counts are recorded in reported outputs. Avoid logging raw personal input or credentials. |
| Provider credentials | Authenticate backend requests | Private backend environment configuration; not committed to source control. |

A saved journey can reveal sensitive information even when raw GPS movement is not retained. Trip snapshots, screenshots, addresses and route geometry should be treated as personal data where they identify or relate to an individual.

### 6.2 Permission and user control

The application requests browser geolocation when the user chooses to use their current location. Permission denial does not prevent conventional planning; users may enter a starting address manually.

The user can stop live navigation, choose whether to save a journey, view their session's history and delete saved trips. The GPS simulation mode is explicitly labeled as not actual GPS tracking and is intended for development demonstrations.

Poor-accuracy GPS readings are rejected by the reported live navigation logic (50-meter maximum accepted accuracy in the demonstrated configuration). This is an input-quality measure, not a privacy or authentication mechanism.

### 6.3 External data processing

| Service | Data needed for functionality |
| --- | --- |
| Google Gemini | Natural-language trip request text and system/schema instructions |
| Geoapify | Address or place queries and relevant geographic search context |
| OpenRouteService | Route coordinates and supported travel profile |
| OpenStreetMap tile service | Map tile requests from the browser, which may reveal viewed areas and connection metadata |
| PostgreSQL | Session-scoped confirmed trip data and ordered stops |

The ordinary AI adapter receives request text rather than a separate raw GPS tracking stream. However, a user may include precise addresses or other personal details in that text, which can be transmitted to Gemini.

Third-party services may apply their own data processing and retention practices. Local deletion does not necessarily delete a provider's independent logs. Their retention, regional processing, quotas and applicable terms must be reviewed before production use. No provider-specific promise about data deletion or model training is made here.

### 6.4 Retention and deletion policy

| Data category | Prototype policy | Status |
| --- | --- | --- |
| Live GPS movement | Process only during active navigation; do not maintain a persistent movement history by default | Design/implementation intent; no exhaustive storage audit |
| Unsaved journey | Do not persist as a saved trip | Explicit-confirmation behavior tested; temporary plan-store lifetime should be confirmed |
| Saved journeys | Keep within the owning session's accessible history until deletion or applicable retention cleanup | View/delete tested |
| Session records | Base schema defaults expires_at to creation time plus 24 hours | Schema verified; expiry enforcement and cleanup scheduling must be verified separately |
| Expired sessions and associated trips | Recommended scheduled purge under a defined retention policy | Not demonstrated as an automated production cleanup job |
| Diagnostic and evaluation data | Keep only necessary sanitized records; restrict access and define retention before deployment | Limited evidence; no formal retention schedule demonstrated |
| Backups and third-party records | Govern separately with deletion and retention procedures | Production work, not demonstrated |

The 24-hour schema default is **not** proof that all expired database rows are automatically removed. A cleanup job and its verification would be required to guarantee a purge schedule.

Trip deletion was verified by repository tests, including the cascade deletion of associated stops. This establishes behavior for the tested application database records, not erasure from backups, screenshots or external providers.

### 6.5 Privacy-aware memory

The schema reserves preferences and evaluation_events tables for future capabilities. The implemented history is session-scoped trip persistence, not a fully implemented cross-session personalization or privacy-aware long-term memory system. No sensitive user traits should be inferred or stored from journey behavior.

## 7. Secret management

Application secrets are configured on the backend through private environment variables.

Examples of variable names (not actual credentials):

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=navigation_db
DB_USER=navigation_user
DB_PASSWORD=your_database_password
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
GEOAPIFY_API_KEY=your_geoapify_api_key
ORS_API_KEY=your_openrouteservice_api_key
```

The repository checks reported during development showed backend/.env and frontend/.env ignored by Git. The environment example files use placeholders and are designed for reviewer setup.

The frontend must not receive Gemini, Geoapify or OpenRouteService secrets through bundled Vite variables or server responses. Only public frontend configuration belongs in the browser build.

The following rules apply:

1. Never commit actual .env files, database passwords, API keys or personal access tokens.
2. Do not print secrets or full authenticated provider URLs in logs.
3. Do not include credentials or session cookies in screenshots or demo recordings.
4. Use restricted and replaceable provider credentials.
5. Rotate and revoke any credential discovered in Git history, application output or a shared recording.
6. For production, use managed secret storage and separate credentials for environments.

A personal access token used to push the CI workflow required appropriate GitHub permissions. The token itself is not part of the application and must not be included in submission artifacts.

The reported Git ignore check confirms current ignore behavior; it is not a complete historical secret scan.

## 8. Logging, observability and redaction

The trace format intentionally emphasizes operational metadata rather than raw prompts, exact coordinates or full provider payloads.

A representative successful tool trace (from recorded development output):

```json
[
  { "tool": "geocode_place", "status": "success", "latencyMs": 1381 },
  { "tool": "search_nearby_places", "status": "success", "latencyMs": 501 },
  { "tool": "estimate_stop_duration", "status": "success", "latencyMs": 1 },
  { "tool": "search_nearby_places", "status": "success", "latencyMs": 359 },
  { "tool": "estimate_stop_duration", "status": "success", "latencyMs": 0 },
  { "tool": "compute_route", "status": "success", "latencyMs": 671 }
]
```

Provider failure logs observed during development include provider host, error type, status or network cause code. These fields aid diagnosis without requiring full request URLs or credentials. Mock model timeout messages are expected in deterministic fault-injection tests.

| Generally useful for diagnostics | Exclude or redact before sharing |
| --- | --- |
| Approved tool name and status | Exact GPS coordinates and personal addresses |
| Latency and attempt count | Raw natural-language requests containing personal details |
| Model name and prompt version | API keys, authorization headers and database passwords |
| Token usage | Session cookies, tokens and full session identifiers |
| Normalized error code | Full authenticated URLs and unnecessary provider payloads |
| Test case identifier and pass/fail | Private trip snapshots and identifiable screenshots |

The above table distinguishes the intended logging policy from a fully verified redaction mechanism. The application has demonstrated limited metadata-focused logging, not a comprehensive audit of all logs. Browser simulation diagnostics contain coordinates; those diagnostics must be treated as potentially sensitive, used for testing only and kept out of public logs. Demo evidence should use non-sensitive public landmarks or explicit test locations.

The evaluation reports are generated JSON artifacts; the schema's evaluation_events table does not demonstrate that every runtime trace is persisted in PostgreSQL. See [Evaluation results](evaluation-results.md).

## 9. Threat model and control coverage

| Risk | Mitigation in prototype | Remaining risk or verification |
| --- | --- | --- |
| Malicious AI tool request | Allow-list and strict argument validation | Broader adversarial live-model testing |
| Indirect prompt injection | Treat provider descriptions as data | Future retrieval and integrations require equivalent checks |
| Hallucinated coordinates or route | Schema rejection and verified mapping data | Provider data may still be incomplete or wrong |
| Unauthorized history access | Session-scoped repository checks | Cookie hardening, session theft and cross-device identity |
| SQL injection | Parameterized query design and bounded tool registry | Audit all queries and least-privilege database grants |
| Arbitrary outbound request | No arbitrary URL tool exposed; provider adapters | Full outbound policy and SSRF review before adding configurable URLs |
| Duplicate trip mutation | Session-scoped idempotency key and transactions | Additional concurrency and replay tests |
| Exposure of provider keys | Backend environment and Git ignore rules | Historical secret scanning and production secret rotation |
| API abuse | Request limits and bounded AI attempts | Distributed rate-limit strategy and provider quota monitoring |
| GPS privacy or mock misuse | Permission flow, no intended continuous trail storage, labeled simulation | Verify production build excludes or disables diagnostics/simulation |
| Provider outage | AI fallback, normalized errors and previous-route retention | External service availability is not guaranteed |
| Misleading ETA | Verified provider estimates, deterministic calculations, UI caveats | No live traffic guarantee or comprehensive real-world driving study |
| Browser XSS or CSRF | Security headers, request validation and server checks | Dedicated browser security testing and deployment-specific CSRF controls |

## 10. Security evaluation evidence

### SEC-001 — Deterministic security and validation

| Case | Scenario | Reported result |
| --- | --- | --- |
| 1 | Approved tool registry | PASS |
| 2 | Unauthorized SQL tool rejected | PASS |
| 3 | Unauthorized URL tool rejected | PASS |
| 4 | Inherited tool property rejected | PASS |
| 5 | Unexpected tool argument rejected | PASS |
| 6 | Unexpected AI coordinates rejected | PASS |
| 7 | Unsupported place category rejected | PASS |
| 8 | Inconsistent deadline rejected | PASS |
| 9 | Invalid provider duration rejected | PASS |
| 10 | Valid stop-duration tool executed | PASS |

### EVAL-002 — Selected advanced reliability and security tests

| Scenario | Reported result |
| --- | --- |
| Requested waypoint order preserved | PASS |
| Untrusted place instructions do not execute | PASS |
| Fallback respects shared time budget | PASS |
| Exhausted budget prevents additional attempts | PASS |
| Late model response rejected | PASS |
| Unconfirmed trip save rejected | PASS |
| AI timeout preserves original request | PASS |
| Failed mapping tool prevents fabricated route | PASS |

### DB-002 — Selected persistence security tests

| Scenario | Reported result |
| --- | --- |
| Duplicate save prevented | PASS |
| Unauthorized read prevented | PASS |
| Unauthorized deletion prevented | PASS |
| Transaction rollback verified | PASS |
| Authorized deletion successful | PASS |
| Cascade deletion verified | PASS |

All 28 defined deterministic regression cases passed with no external API calls. The 7-suite live integration run also passed after earlier provider/network interruptions. GitHub Actions reported success for the backend regression and frontend production build jobs for commit 5dd9127.

These results substantiate the tested controls only. Deterministic tests control dependency behavior and verify assertions; they do not replace live provider integration, a penetration test or a full privacy audit.

### Reproduce the tests

From the repository root:

```bash
cd backend
npm ci
npm test
```

For the live integration suite, configure the provider credentials and PostgreSQL, apply the base schema and migration as documented, and run the backend in a separate terminal when required:

```bash
npm run test:integration
```

Relevant evidence:

- [Deterministic regression evidence](evidence/EVAL-002-01-deterministic-regression-28-tests-passed.png)
- [Live integration success](evidence/EVAL-001-04-integration-evaluation-success.png)
- [Trip repository tests](evidence/DB-002-03-trip-repository-tests.png)
- [Trip API tests](evidence/DB-002-05-trip-api-tests.png)
- [Location permission denial](evidence/UI-002-02-01-gps-permission-denied.png)
- [Manual address fallback](evidence/UI-002-02-02-manual-address-fallback.png)
- [Route deviation detection](evidence/LIVE-002-01-route-deviation-detected.png)
- [Regression test script](../backend/scripts/run-evaluation.js)
- [Security test script](../backend/scripts/test-ai-security.js)
- [Advanced test script](../backend/scripts/test-ai-advanced.js)
- [GitHub Actions](https://github.com/priyankaaust/ai-navigation-platform/actions)

Transcript-style evidence reconstructed from recorded output should be labeled as such. The test reports and source scripts remain the primary reproducible evidence.

## 11. Production hardening and known gaps

The local prototype is not intended to be exposed directly as a public production navigation service. The following controls are recommended or need verification before such a deployment:

| Priority | Action | Reason |
| --- | --- | --- |
| High | Verify session entropy, expiry enforcement, secure cookie attributes and CSRF protections | Protect session ownership in public deployment |
| High | Use HTTPS and restrict database network access | Protect data in transit and database access |
| High | Review database role grants and separate runtime from migration privileges | Enforce database least privilege |
| High | Implement and verify automatic expired-session cleanup and a defined data-retention schedule | Ensure expiration results in actual data removal when required |
| High | Audit log redaction, route snapshots and error paths; prevent raw location logging in production | Minimize personal data disclosure |
| High | Verify simulation and debug helpers are disabled or excluded from production | Prevent unintended test behavior |
| High | Review provider data handling and publish an accurate privacy notice | Inform users of external processing |
| Medium | Review dependencies, perform secret/history scanning and security regression | Identify vulnerable code and leaked credentials |
| Medium | Expand malicious-input, concurrent save, authorization and browser security tests | Improve coverage beyond defined scenarios |
| Medium | Implement operational monitoring, backup retention and deletion procedures | Improve reliability and data governance |

Registered-user accounts, long-term preference management, comprehensive security testing, formal privacy compliance review and reliable production deployment remain outside the demonstrated scope. No compliance certification or production-grade privacy guarantee is claimed.

## 12. Conclusion

NavPilot AI separates language-model interpretation from deterministic and privileged application operations. Its security design combines validation, bounded tools, server-side session authorization, explicitly confirmed persistence, secret separation and failure handling. The reported regression tests demonstrate selected AI security and reliability controls, and the repository tests demonstrate session-scoped history operations.

Privacy is addressed through permission-based location acquisition, a manual alternative, a design that avoids persistent continuous GPS trails, and user-controlled trip saving and deletion. Remaining gaps — especially automated retention, deployment hardening, full trace-redaction auditing and provider-specific data governance — are identified rather than represented as completed production controls.

## Related documentation

- [Architecture](architecture.md)
- [AI design](ai-design.md)
- [Advanced capabilities](advanced-capabilities.md)
- [Evaluation results](evaluation-results.md)
- [API reference](api-reference.md)
- [Known limitations](known-limitations.md)
