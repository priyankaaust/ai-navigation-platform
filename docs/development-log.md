# NavPilot AI — Development Log

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform
**Development approach:** Incremental, evidence-driven, AI-assisted software engineering
**Development period represented:** December 18–25, 2026

## 1. Purpose and interpretation

This development log consolidates the major implementation milestones, technical decisions, debugging discoveries, verification evidence and remaining improvements for NavPilot AI.

The timeline is reconstructed from recorded development discussions, terminal output, screenshots, source excerpts and reported Git history. Dates identify the approximate periods in which work was observed, not a complete time sheet or independently verified commit timestamp for every activity. Where a source does not establish an exact date, the work is grouped by development phase.

The project was implemented using an AI-assisted engineering workflow. I contributed to requirements analysis, application logic and code development, cost-conscious provider selection, integration, diagnostic investigation, testing and verification. ChatGPT provided substantial design proposals, code and test generation, debugging guidance and documentation assistance. Google Gemini is the separate runtime AI provider integrated into the application. See [AI assistance and developer contribution](ai-assistance.md).

## 2. Development principles

The following principles guided the project:

- Implement a working baseline before adding advanced features.
- Keep geographic facts and travel calculations grounded in actual provider responses.
- Use a low-cost development stack based on open-source technologies, open geographic data and accessible hosted APIs where suitable.
- Separate AI interpretation from deterministic business logic and privileged application operations.
- Validate requests, AI output, tool arguments and provider data.
- Preserve user control over location access, material changes and saved trips.
- Treat failures as diagnostic evidence and correct the observed issue rather than masking it.
- Test incrementally, preserve evidence of both passing and failed runs and document limitations accurately.

Open-source software and free-tier hosted API access are not equivalent. Hosted provider usage remains subject to the applicable licensing, availability, quotas and pricing. Actual monetary billing was not measured.

## 3. Milestone overview

| Phase | Approximate period | Main outcome | Status |
| --- | --- | --- | --- |
| Foundation | Dec 18 | Monorepo, backend, PostgreSQL schema and architecture foundation | Implemented |
| Geographic integration | Dec 19–20 | Provider validation, geocoding, nearby search and reusable routing services | Implemented and tested |
| Navigation services and API | Dec 20–21 | Category-aware resolution, multi-stop planning, ambiguity handling and REST validation | Implemented and tested |
| Runtime AI orchestration | Dec 21–22 | Gemini structured intent, verified tool calls, deterministic constraints and model fallback | Implemented and tested |
| Frontend integration | Dec 22 | AI/manual planning, location permissions, interactive map and constraint feedback | Implemented and browser-tested |
| Trip persistence | Dec 22 | Anonymous sessions, confirmed saves, history, deletion and idempotency | Implemented and tested |
| Live adaptation | Dec 22–23 | GPS-aware progress, deviation detection, recalculation and simulation | Implemented and demonstrated using simulation |
| Evaluation and reliability | Dec 23 | Automated deterministic and integration suites, AI safeguards and CI | Reported passing runs |
| Documentation and submission preparation | Dec 24–25 | Technical documents, evidence organization, project naming and walkthrough preparation | Documents prepared; final local review and submission remain |

```mermaid
flowchart LR
    F["Foundation"] --> G["Geographic services"]
    G --> N["Navigation REST API"]
    N --> A["AI orchestration"]
    A --> U["Frontend integration"]
    U --> D["Session persistence"]
    D --> L["Live adaptation"]
    L --> E["Evaluation and CI"]
    E --> P["Documentation and demo preparation"]
```

The phases overlap. For example, AI and backend refinement continued after frontend integration.

## 4. Phase 1 — Foundation and architecture

**Approximate period:** December 18, 2026

### Work completed

- Created the monorepo structure with frontend, backend, database, tests and documentation directories.
- Established the React/Vite frontend and Node.js/Express backend.
- Configured PostgreSQL through node-postgres.
- Added a health endpoint to check database connectivity.
- Defined the database schema with users, sessions, trips, stops, preferences and evaluation_events tables.
- Added foundational HTTP controls, including Helmet, CORS, JSON request-size limits and API rate limiting.
- Separated private environment values from repository configuration.

### Design decision

Use a modular architecture with independent frontend, REST API, AI adapter, mapping services, deterministic business logic and persistence layers.

The initial database schema includes the foundation for future user identity, preferences and evaluation events. Those tables do not establish that registered-user authentication or long-term personalization were implemented.

### Verification

A later PostgreSQL inspection confirmed the six expected tables existed. Backend health and database connectivity were established during development. The backend is configured to listen on the loopback interface for local development.

## 5. Phase 2 — Cost-conscious geographic services

**Approximate period:** December 19–20, 2026

### Work completed

- Chose a mapping approach using Leaflet and OpenStreetMap-based map display, Geoapify geocoding/nearby places, and OpenRouteService routing.
- Implemented reusable provider communication and geographic utility modules.
- Verified that actual provider results could resolve known locations, search nearby establishments and calculate routes.
- Tested multi-stop route geometry and travel-duration calculations.

### Design decision

Use real mapping/places services rather than asking a language model to generate coordinates, distances or travel times. Keep provider-specific behaviour behind dedicated service modules so the rest of the application can use normalized data.

### Evidence

| Evidence identifier | Verification |
| --- | --- |
| GEO-001 | Live geocoding succeeded |
| GEO-002 | Live nearby-place search succeeded |
| ORS-001 | Live routing succeeded |
| ORS-002 | Multi-stop routing succeeded |
| SVC-001 | Geoapify service validation |
| SVC-002 | Routing service validation |

Relevant evidence is indexed in [Provider validation](provider-validation.md) and [Mapping provider decision](mapping-provider-decision.md).

Reported reusable-routing-service commit: c99c077.

## 6. Phase 3 — Navigation orchestration and validated REST API

**Approximate period:** December 20–21, 2026

### Work completed

- Implemented conventional journey planning from a valid origin, destination and ordered waypoints.
- Added location resolution, geographic context, category-aware interpretation and explicit candidate confirmation.
- Developed Zod request schemas, request-validation middleware and centralized error handling.
- Registered the navigation REST operations for resolve, nearby, plan and route.
- Verified that unexpected fields, invalid coordinates and unsupported location constraints were rejected.

### Debugging discovery: ambiguous place entities

The provider returned entities named The Rooms that represented separate geographic concepts, including a museum and a bus stop. A name match alone was therefore insufficient.

The resolution strategy used provider category information, place identifiers and explicit user confirmation instead of incorrectly merging distinct candidates or guessing.

### Verification

The navigation service tests covered known-location resolution, single and multi-stop journeys, category resolution, user-confirmed place IDs and invalid mappings. The later navigation REST test returned 11 passing cases. A separate seven-case error-handler test verified normalized errors for invalid input, provider failure/unavailability/timeout, malformed JSON, oversized requests and unexpected internal errors.

Reported commits:

- 51f49a8 — Implement category-aware navigation orchestration and ambiguity resolution.
- 3792ff8 — Implement validated navigation REST API endpoints.

See [API reference](api-reference.md) for the current endpoint contract.

## 7. Phase 4 — Runtime AI orchestration and constraint evaluation

**Approximate period:** December 21–22, 2026

### Work completed

- Installed the Google Gen AI SDK and configured the runtime model privately.
- Listed available Gemini models and verified live API connectivity.
- Implemented versioned prompts and structured output schemas.
- Added independent Zod validation of the generated trip intent.
- Introduced a limited tool registry for verified geocoding, nearby search, visit-duration estimation, routing and guarded trip saving.
- Implemented deterministic hard/soft time-constraint evaluation.
- Connected the AI planner to the REST API.
- Added automatic fallback between eligible configured models and a conventional-planning fallback when AI interpretation was unavailable.

The normal planner controls the tool sequence. AI output is not used as authority to invent a location, route or duration.

### Debugging discovery: provider-model availability

The initially configured Gemini model returned HTTP 503 due to high demand. I shared the actual error and tested another available model. A successful alternate-model test supported configurable primary and fallback models rather than assuming one model would always be available.

Recorded structured-generation observations included approximately 1,296 ms and 1,361 ms for successful earlier model tests, as well as a later successful standalone test at 3,807 ms. A production-adapter test reported 1,637 ms and 685 total tokens.

These are individual test observations, not a production response-time promise. The shared AI-generation budget targets ten seconds; live mapping and routing add further end-to-end latency.

### Example verified journey

The user requested Avalon Mall, a required five-minute gas stop, optional coffee and a 30-minute maximum journey duration.

One recorded successful live journey returned:

| Result | Observation |
| --- | ---: |
| Fuel stop | North Atlantic (5 min, required) |
| Coffee stop | Tim Hortons (10 min, application estimate) |
| Route distance | 4.3196 km |
| Estimated travel time | 9.1433 min |
| Estimated stop time | 15 min |
| Total estimated duration | 24.1433 min |
| Maximum allowed time | 30 min |
| Constraint evaluation | Satisfied |
| Estimated time buffer | 5.8567 min |

The route and place choices are historical test results. Different provider responses or origins may produce different routes.

A later live REST trace recorded successful fallback to gemini-3.1-flash-lite after an initial model attempt failed, with a total AI attempt time of 2,373 ms and total REST request time of 5,341 ms. Six recorded tool calls completed successfully.

Relevant evidence: AI-001, AI-003, AI-007 and AI-010. See [AI design](ai-design.md).

## 8. Phase 5 — Frontend and end-to-end planning

**Approximate period:** December 22, 2026

### Work completed

- Added manual and AI planning modes to the React application.
- Implemented browser location acquisition and manual starting-address fallback.
- Connected the frontend to the navigation and AI REST APIs.
- Rendered route geometry, origin/destination markers, stops, distance and duration.
- Added journey itinerary, clarification and time-constraint feedback.
- Demonstrated a hard-constraint conflict and location selection/confirmation.
- Replaced development placeholders with actual application responses.

### Verification

| Browser scenario | Reported outcome |
| --- | --- |
| Location permission denied | Manual starting-address alternative available |
| Manual route request | Journey and route displayed |
| Natural-language multi-stop request | Verified stops and route displayed |
| Hard time conflict | Conflict feedback displayed |
| Ambiguous location | Clarification presented and selected candidate confirmed |

Relevant evidence: UI-002-02-01, UI-002-02-02, UI-002-03, UI-002-04, UI-002-05, UI-002-06-01 and UI-002-06-02.

Reported commit: d24a15f — Integrate AI and manual journey planning with interactive map and constraint evaluation.

## 9. Phase 6 — Anonymous sessions and trip history

**Approximate period:** December 22, 2026

### Work completed

- Verified the existing PostgreSQL schema and applied the non-destructive trip-snapshot migration.
- Introduced anonymous browser-session context.
- Implemented proposed-plan identifiers and explicitly confirmed saves.
- Added session-scoped listing, retrieval and deletion of saved journeys.
- Added ordered stops, history snapshots and transactional persistence.
- Enforced session-scoped idempotency for repeated save operations.

### Product decision: repeat journeys versus retries

During browser testing, I questioned whether two trips with the same origin and destination should both be retained in a single session.

The product distinction is that intentional new journeys may share the same destination but differ in stops, time constraints or purpose. A retry of the same save operation is not a new journey.

The idempotency design prevents unintended duplication for a reused save key while permitting distinct intentional journey records. This does not impose global uniqueness on the destination or travel route.

### Verification

All ten reported trip-repository cases passed:

1. Trip saved.
2. Ordered stops saved.
3. Duplicate save prevented.
4. History retrieved.
5. Journey snapshot retrieved.
6. Unauthorized read prevented.
7. Unauthorized deletion prevented.
8. Transaction rollback verified.
9. Authorized deletion successful.
10. Cascade deletion verified.

Relevant evidence: DB-002-03, DB-002-05 and DB-002-06-01.

Reported commit: 3cf6af6 — Implement session-scoped trip persistence and history interface.

The implemented history uses anonymous session identity. Registered accounts, full long-term preference management and automatic expired-session cleanup are not claimed as completed.

## 10. Phase 7 — Live navigation, adaptation and failure recovery

**Approximate period:** December 22–23, 2026

### Work completed

- Implemented active navigation state, location-update processing and remaining-route estimates.
- Added a reported-accuracy check for GPS readings.
- Implemented route-deviation detection and requests to recalculate the remaining route.
- Added a development GPS simulator to reproduce on-route and off-route events while stationary.
- Clearly labeled simulated readings in the interface.
- Retained the previous route and displayed feedback when a recalculation request failed.

### Debugging discovery: GPS accuracy

The prototype was tested in a desktop browser, where real location readings could report approximately 79–81 meters of accuracy. The observed configured maximum accepted accuracy was 50 meters.

The app correctly rejected those imprecise readings. A development simulation enabled controlled test positions with 10-meter reported accuracy. This verified the route-progress logic without requiring road driving.

### Debugging discovery: DNS and provider failure

During an off-route scenario, route recalculation returned HTTP 502. The backend logged the network cause EAI_AGAIN. A terminal curl request failed to resolve the routing-provider host, and Windows nslookup returned Query refused.

The diagnostics indicated a DNS/network resolution blocker for that request. The previous route remained visible, with a clear recalculation failure message. Later successful provider availability allowed the recalculation and GPS-progress recovery to be demonstrated.

### Recorded simulation evidence

| Scenario | Observed result |
| --- | --- |
| Accepted simulated on-route reading | 10-meter accuracy accepted; route progress updated |
| Simulated movement | Remaining estimate changed; one recorded on-route estimate was 0.97 km and 1.8 min |
| Off-route reading | Possible route deviation detected |
| Successful recalculation | Route recalculation count increased to 1 |
| Latest recalculated provider estimate | 2.56 km and 4.5 min |
| GPS-based progress recovery | 2.11 km and 3.7 min remaining; 34 m deviation and 1 recalculation |

Evidence:

- [LIVE-002-01: Route deviation detected](evidence/LIVE-002-01-route-deviation-detected.png)
- [LIVE-002-02: Rerouting and refreshed route estimate](evidence/LIVE-002-02-rerouting-eta-refresh.png)
- [LIVE-002-03: GPS progress recovery](evidence/LIVE-002-03-gps-progress-recovery.png)

These are simulated GPS movement scenarios with live route-provider integration when available. They are not actual road-driving measurements, safety certification or a guarantee of ETA accuracy.

## 11. Phase 8 — Deterministic evaluation, security and continuous integration

**Approximate period:** December 23–24, 2026

### Testing reliability decision

A live hard-constraint test initially returned fallback_required instead of constraint_conflict because Gemini was unavailable. This revealed that live external dependencies could prevent tests from reaching the deterministic rule being examined.

The evaluation design was refined to inject controlled test dependencies and distinguish deterministic regression from live integration tests. This allows the application's own logic to be verified independently of third-party API outages, while retaining real-provider verification in a separate suite.

### Advanced regression coverage

Additional tests covered:

- Preservation of explicit waypoint ordering.
- Untrusted provider place descriptions that must not execute instructions.
- Unauthorized SQL/URL tool names and unexpected arguments.
- Unsupported AI-generated coordinates and invalid provider durations.
- Shared AI fallback time budgets and late responses.
- Prevention of unconfirmed trip saves.
- Preservation of the original request after AI timeout.
- Prevention of fabricated routes when mapping fails.

### Deterministic evaluation

| Suite | Cases | Result |
| --- | ---: | --- |
| AI orchestration | 10 | PASS |
| AI security and validation | 10 | PASS |
| Advanced AI evaluation | 8 | PASS |
| Total | 28 | 100% of defined cases, no external API calls |

The reported regression suite ran successfully in both 522 ms and 662 ms in two recorded runs. These are mock-based test-execution measurements, not live AI latency.

### Live integration evaluation

| Recorded run | Suites passed | Suite pass rate | Total runtime |
| --- | ---: | ---: | ---: |
| Initial observed run | 5/7 | 71.43% | 45,778 ms |
| Network/provider interruption run | 1/7 | 14.29% | 60,665 ms |
| Successful recorded rerun | 7/7 | 100% | 44,293 ms |

Earlier failures were retained. The failed runs contained provider/network-dependent failures; the precise cause of every failed suite was not independently established. The successful rerun demonstrates that the seven defined live suites passed in that run. It does not establish a universal production availability or model accuracy rate.

The seven live suites cover Gemini generation, geocoding, routing, multi-stop routing, navigation service, navigation REST API and trip repository.

### Continuous integration and repository update

- Configured the regression workflow for backend tests and frontend production build.
- Ran the deterministic suite locally and built the frontend successfully.
- Ran git diff --check with no reported output.
- Verified real backend/frontend .env files, node_modules and frontend build output were ignored in the reported Git status.
- Added environment configuration guidance for reproducibility.
- Resolved an initial Git push rejection caused by a personal access token lacking the permission to create or update the workflow file.
- Successfully pushed implementation commit 5dd9127.
- Observed both CI jobs passing; the reported workflow duration was 24 seconds.

Reported commit: 5dd9127 — Implement live navigation, advanced AI reliability and automated regression testing.

Relevant evidence:

- [Successful live integration](evidence/EVAL-001-04-integration-evaluation-success.png)
- [Deterministic regression result](evidence/EVAL-002-01-deterministic-regression-28-tests-passed.png)
- [Evaluation results](evaluation-results.md)
- [GitHub Actions](https://github.com/priyankaaust/ai-navigation-platform/actions)

The EVAL-002-01 terminal-style transcript was reconstructed from actual supplied test output. It should be clearly labeled as a reconstructed transcript, not an original screenshot. Reproducible source tests and generated JSON reports are the primary evaluation evidence.

## 12. Phase 9 — Documentation, evidence and final preparation

**Approximate period:** December 24–25, 2026

The documentation was updated to reflect the implemented prototype rather than earlier planned components. Technical descriptions, diagrams, test outputs and limitations were organized as a portfolio-ready project without employer-specific naming.

| Document | Purpose |
| --- | --- |
| [README](../README.md) | Project overview and reproducible setup |
| [Architecture](architecture.md) | Components, data flow and user-story process |
| [AI design](ai-design.md) | Model, prompt, schema, tools, constraints and fallback |
| [Advanced capabilities](advanced-capabilities.md) | Validated orchestration and evaluation capability coverage |
| [Evaluation results](evaluation-results.md) | Deterministic and integration tests, expected outcomes, observed results and limitations |
| [Security and privacy](security-privacy.md) | Authorization, validation, retention, redaction, secrets and remaining controls |
| [API reference](api-reference.md) | REST routes, request schemas, response contracts and examples |
| [Known limitations](known-limitations.md) | Scope boundaries and prioritized future improvements |
| [AI assistance](ai-assistance.md) | Transparent explanation of AI use and developer contributions |
| Development log (this document) | Milestones, debugging and implementation history |
| [Mapping provider decision](mapping-provider-decision.md) | Provider choice rationale |
| [Provider validation](provider-validation.md) | Geographic and backend service verification evidence |

The document preparation process uses supplied source and recorded evidence. Prepared files still need to be placed in the local repository, reviewed for consistency, committed and pushed. Preparation does not imply that all final documents have already been published.

## 13. Key debugging decisions and lessons learned

| Issue | Diagnostic evidence | Engineering response | Lesson |
| --- | --- | --- | --- |
| Multiple geographic entities shared a name | Different provider IDs/categories | Category-aware resolution and confirmation | High confidence alone does not establish a unique place |
| Gemini model temporarily unavailable | HTTP 503 high-demand response | Configurable fallback model and manual mode | Separate transient provider health from business requirements |
| Constraint test reached fallback instead of conflict | Assertion mismatch during a live provider outage | Inject predictable test dependencies | Deterministic rules should be testable without live APIs |
| Model response exceeded or exhausted allowed budget | Controlled timeout/late-response test | Shared attempt budget and rejection of late responses | Retries must respect a bounded overall budget |
| Mapping endpoint temporarily unavailable | HTTP 502/503 observations | Error normalization and later live retest | Preserve the failure; do not fabricate a route |
| DNS resolution blocked recalculation | EAI_AGAIN, curl resolution failure, nslookup refusal | Previous route retained; retest after connectivity recovered | Diagnose network failures before changing correct application logic |
| GPS quality too low | Accuracy readings exceeded configured threshold | Reject noisy readings and use labeled test simulation | Input-quality validation matters in live navigation |
| Same route saved more than once | Browser history use case | Distinguish new intentional journeys from save retries | Idempotency is operation-specific, not destination uniqueness |
| GitHub rejected workflow push | Token lacked workflow permission | Corrected authentication and verified CI | Deployment tooling has its own security boundaries |

## 14. Recorded Git implementation milestones

The following entries come from Git output supplied during development. The order reflects the reported history, not a complete repository log.

| Commit | Reported commit message |
| --- | --- |
| c99c077 | Implement and validate reusable routing service |
| 51f49a8 | Implement category-aware navigation orchestration and ambiguity resolution |
| 3792ff8 | Implement validated navigation REST API endpoints |
| d24a15f | Integrate AI and manual journey planning with interactive map and constraint evaluation |
| 3cf6af6 | Implement session-scoped trip persistence and history interface |
| 5dd9127 | Implement live navigation, advanced AI reliability and automated regression testing |

The last implementation commit specifically reported as both local HEAD and remote origin/main was 5dd9127. This is a historical observation, not a claim that no subsequent documentation commits exist. Check the current repository using:

```bash
git status -sb
git log -10 --oneline
```

Do not replace or rewrite commit history to match this summary.

## 15. Final verification and handoff checklist

Before final delivery, verify against the latest local repository rather than relying only on this historical log.

- [ ] Confirm README installation, database setup/migrations and environment examples match the actual project.
- [ ] Confirm actual credentials and temporary session-cookie files are not tracked.
- [ ] Confirm the documentation files have been placed in the repository and use the generalized NavPilot AI name.
- [ ] Review relative evidence links and remove obsolete or duplicate evidence where appropriate.
- [ ] Clearly label mock/simulation outputs and reconstructed transcripts.
- [ ] Regenerate deterministic regression report using npm test in backend.
- [ ] Run live integration tests with configured providers and a running backend when required; preserve any failures honestly.
- [ ] Verify frontend production build using npm run build in frontend.
- [ ] Confirm core browser flows: manual/AI planning, clarification, conflict, saving, history and deletion.
- [ ] Demonstrate live-navigation simulation while stationary; keep the simulation label visible.
- [ ] Verify GitHub Actions workflow success after the final commits.
- [ ] Confirm git status is clean and the remote includes the intended commits.
- [ ] Review the AI assistance declaration and be prepared to explain the implementation and your contribution.
- [ ] Prepare and record the walkthrough with a clear introduction, feature demo, architecture, evaluation, limitations and personal reflection.
- [ ] Verify the video and repository links are accessible to the intended reviewer.

These are the **final recommended checks**. They are unmarked deliberately; the previous successful test and CI runs are recorded above, but a new final verification must not be claimed before it is executed.

## 16. Reflection and next steps

NavPilot AI demonstrates an integrated application that combines AI intent interpretation with validated tools, deterministic evaluation, verified mapping providers, session-scoped persistence and automated testing.

The most important development lessons were cost-conscious selection of technologies, using provider data as the source of geographic facts, separating probabilistic AI from deterministic logic, validating model-generated data and using concrete diagnostic evidence to guide code revisions. AI assistance improved productivity, while hands-on development, testing and engineering judgment remained important throughout the project.

The prototype should now be stabilized and explained clearly rather than expanding its scope immediately. Future work is documented in [Known limitations and future improvements](known-limitations.md), including production security, retention enforcement, broader testing, mobile GPS validation, predictive ETA and more advanced route optimization.

No production readiness, complete real-world safety validation, comprehensive AI accuracy or guaranteed arrival time is claimed.
