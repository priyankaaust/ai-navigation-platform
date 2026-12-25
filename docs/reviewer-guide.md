# NavPilot AI — Reviewer Guide and Requirements Coverage

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform

This guide is the recommended starting point for reviewing the technical implementation. It maps the product requirements to the working prototype, identifies the most relevant evidence, and explains what is contained in the documentation directory. Detailed design decisions and individual test outcomes are linked rather than duplicated.

**Scope:** Local functional prototype with AI-assisted journey orchestration and automated evaluation as the two principal advanced capabilities. GPS movement was demonstrated using explicitly labeled simulation. Live provider results, controlled mock tests and simulated inputs are distinguished throughout.

## 1. Quick review

| What to review | Start here |
| --- | --- |
| What the application implements | [Requirements coverage](#2-requirements-coverage) |
| How to install and run it | [Project README](../README.md) |
| How the system works | [Architecture](architecture.md) and [AI design](ai-design.md) |
| Whether the defined tests pass | [Evaluation summary and evidence](#4-evaluation-summary-and-evidence) |
| What the developer contributed | [AI assistance and developer contribution](ai-assistance.md) |
| What is not implemented | [Known limitations](known-limitations.md) |

In brief: users can plan manual or natural-language multi-stop journeys, clarify geographic ambiguity, evaluate time constraints, display verified routes, save/delete journeys within their session and demonstrate location-aware route recalculation. The backend uses Node.js and Express, PostgreSQL persistence, validated Gemini intent and separate geographic provider adapters.

## 2. Requirements coverage

The status column describes the scope demonstrated by the recorded development evidence. It is not an external grading result or production certification.

| Product / engineering requirement | Coverage in NavPilot AI | Evidence / detail |
| --- | --- | --- |
| Location permission and current-location acquisition; graceful denial | Implemented; permission handling and manual origin fallback demonstrated | [Permission denied](evidence/UI-002-02-01-gps-permission-denied.png), [manual fallback](evidence/UI-002-02-02-manual-address-fallback.png) |
| Natural-language destination and waypoint understanding | Implemented using structured Gemini intent | [AI journey](evidence/UI-002-04-ai-multistop-journey-success.png), [AI design](ai-design.md) |
| Targeted clarification and verified place resolution | Implemented and tested; category-aware candidates and explicit selection | [Clarification](evidence/UI-002-06-01-location-clarification.png), [confirmation](evidence/UI-002-06-02-location-confirmed.png) |
| Trusted geocoding and nearby places | Implemented through Geoapify; no model-invented coordinates | [Geocoding](evidence/GEO-001-geocoding-success.png), [nearby search](evidence/GEO-002-nearby-places-success.png) |
| Route calculation, map, distance, ETA and multiple waypoints | Implemented through OpenRouteService and Leaflet | [Multi-stop service](evidence/ORS-002-multi-stop-success.png), [map demonstration](evidence/UI-002-04-ai-multistop-journey-success.png) |
| Live location updates, off-route detection and rerouting | Implemented; controlled GPS simulation with live routing when available; no comprehensive real-road validation | [Deviation](evidence/LIVE-002-01-route-deviation-detected.png), [rerouting](evidence/LIVE-002-02-rerouting-eta-refresh.png), [progress recovery](evidence/LIVE-002-03-gps-progress-recovery.png) |
| Address/trip history with viewing and deletion | Implemented as session-scoped saved journey snapshots; no separate registered-user or independent address-history product claimed | [Trip repository](evidence/DB-002-03-trip-repository-tests.png), [trip API](evidence/DB-002-05-trip-api-tests.png) |
| Required Node.js/Express backend, PostgreSQL and REST API | Implemented; server, validators, repositories, schema and migration documented | [REST API](api-reference.md), [architecture](architecture.md), [database schema](../database/schema.sql) |
| AI failure fallback and target 10-second AI timeout | Implemented; bounded AI-generation budget and conventional fallback; end-to-end mapping time is separate | [Automatic model fallback](evidence/AI-007-automatic-model-fallback.png), [evaluation](evaluation-results.md) |
| Server-side orchestration, validation and authorization | Implemented within prototype scope; approved tools, strict schemas, ownership checks and explicit save confirmation | [AI design](ai-design.md), [security and privacy](security-privacy.md) |
| Reliability, idempotency, rate limits and useful error messages | Implemented and tested in defined scenarios; external dependencies can still fail | [Trip repository tests](evidence/DB-002-03-trip-repository-tests.png), [API reference](api-reference.md) |
| Location-data minimization, secret handling and deletion | Implemented controls and documented limitations; full redaction audit and automated retention cleanup not demonstrated | [Security and privacy](security-privacy.md) |
| Automated testing and end-to-end demonstrations | 28 deterministic cases and seven live integration suites passed in recorded successful runs; browser scenarios manually demonstrated | [Evaluation results](evaluation-results.md), [CI evidence](evidence/CI-001-01-github-actions-regression-success.png) |

### Selected advanced capabilities

| Capability | Implemented scope | Qualification |
| --- | --- | --- |
| **Agentic trip-planning orchestration** | Typed intent, schema-constrained output, approved tools, verified places and routing, deterministic time evaluation, bounded fallback, explicit confirmation before saving | Bounded server-controlled workflow, not unrestricted autonomous execution |
| **Self-checking AI, evaluation and observability** | 28 deterministic cases; live integrations; tool-order and security assertions; latency/token metadata; JSON reports; CI on code changes | Defined test outcomes only; actual billed cost, independent clarification-quality ratings and comprehensive trace-redaction auditing are not demonstrated |

Further constraint-aware planning and prompt-injection controls are implemented within the supported scope. Full multi-objective optimization, registered-user personalization, voice, visual understanding, retrieval-augmented knowledge, proactive disruption monitoring and predictive ETA are not claimed as completed advanced capabilities.

For a detailed explanation, see [Advanced capabilities](advanced-capabilities.md).

## 3. Demonstrated acceptance scenarios

| Scenario | Demonstration and expected outcome | Evidence |
| --- | --- | --- |
| Natural-language multi-stop journey | Interpret a destination, required fuel stop, optional coffee stop and maximum journey time; compute verified route and evaluate feasibility | [AI journey](evidence/UI-002-04-ai-multistop-journey-success.png) |
| Impossible time constraint | Calculate total estimated time and explain the conflict rather than silently change requirements | [Hard constraint conflict](evidence/UI-002-05-hard-constraint-conflict.png) |
| Ambiguous place | Present or resolve verified candidates and use explicit category/selection confirmation | [Location clarification](evidence/UI-002-06-01-location-clarification.png) |
| Untrusted provider content | Reject unauthorized operations and treat place instructions as data | [Deterministic test results](evaluation-results.md) |
| Model or mapping outage | Use eligible model fallback or manual input; do not invent a route; retain previous route on recalculation failure | [Fallback](evidence/AI-007-automatic-model-fallback.png), [failure evaluation](evaluation-results.md) |
| GPS route deviation | Detect deviation, calculate remaining route and recover simulated progress | [GPS simulation evidence](evidence/live-navigation/) |

The first three scenarios can be reproduced using the browser application. The security and failure scenarios also have controlled automated tests. Provider-dependent outcomes may vary.

## 4. Evaluation summary and evidence

| Verification | Recorded result |
| --- | --- |
| AI orchestration | 10/10 deterministic cases passed |
| AI security and validation | 10/10 deterministic cases passed |
| Advanced AI evaluation | 8/8 deterministic cases passed |
| **Combined deterministic regression** | **28/28 passed; zero external API calls** |
| **Live integration** | **7/7 suites passed in a recorded successful run** |
| Navigation REST API | 11/11 reported cases passed |
| Trip repository | 10/10 reported cases passed |
| Frontend production build | Passed in recorded run |
| GitHub Actions | Both regression and build jobs passed in recorded run |

These figures apply to the defined cases and recorded execution environments, not to all possible requests or production reliability. Earlier live integration runs encountered failures, and those reports are retained.

Recommended evidence to inspect first:

- [Deterministic regression summary](evidence/EVAL-002-01-deterministic-regression-28-tests-passed.png) — reconstructed terminal-style transcript based on recorded test output, not an original screenshot.
- [Live integration success](evidence/EVAL-001-04-integration-evaluation-success.png) — successful live suite evidence.
- [Final integration evidence](evidence/EVAL-003-01-final-integration-success.png) — additional final-run screenshot stored in the repository.
- [CI success](evidence/CI-001-01-github-actions-regression-success.png) — automated workflow evidence.
- [Evaluation results](evaluation-results.md) — detailed scenarios, expected and observed outcomes, timings, limitations and evidence references.

## 5. What the JSON files mean

The JSON files are machine-readable evaluation artifacts created by the test runner or retained as snapshots of its output. They record test execution, outcomes and timing; they are not application configuration files, database backups, AI training data or stored trip history.

| JSON file | What it contains / why it is retained |
| --- | --- |
| [evaluation-results.generated.json](evaluation-results.generated.json) | Generated deterministic regression report, including suite/case outcomes and execution durations. Updated when running the backend regression runner. |
| [integration-results-initial.json](integration-results-initial.json) | Retained earlier live-integration result, including unsuccessful outcomes. Demonstrates transparent failure reporting rather than keeping only passing runs. |
| [integration-results-success.json](integration-results-success.json) | Retained successful live-integration snapshot. Provides evidence that the defined suites passed in a successful run. |
| [integration-results-final.json](integration-results-final.json) | Retained final integration report for handoff. Review its actual status and timestamp rather than assuming the filename establishes a pass. |
| `integration-results.generated.json` | The normal output filename generated by the live integration runner. It is overwritten by subsequent live runs and may be absent if the output was moved to a named snapshot. |

Typical report fields include execution mode, execution timestamp, total/passed/failed suites, suite pass rate, execution time, individual suite statuses, exit codes and case-level results where supported. The exact report fields differ depending on the runner version and available case details.

**Review recommendation:** Read the Markdown [evaluation report](evaluation-results.md) for interpretation; inspect the relevant JSON for reproducible machine-readable results. There is no need to read all historical JSON snapshots to understand the application.

## 6. What the evidence folder means

The [evidence directory](evidence/) contains visual records of testing and implementation milestones. It supports, rather than replaces, the executable tests and generated reports.

| Prefix / group | Evidence type |
| --- | --- |
| GEO, ORS | Geographic search, nearby places and routing-provider validation |
| SVC | Reusable backend services and conventional REST API |
| AI | Model generation, structured adapter results, fallback and orchestration |
| UI | Browser location permissions, manual/AI journeys, constraint conflicts and clarification |
| DB | Trip persistence, history, ownership and deletion tests |
| LIVE | Simulated GPS progress, deviation detection, route recalculation and recovery |
| EVAL | Deterministic and integration evaluation runs |
| CI | GitHub Actions automated test/build verification |
| live-navigation/ | Detailed step-by-step GPS simulation evidence |

Some terminal-style images are reconstructed from recorded test output and must be clearly identified as such. GPS simulation demonstrates controlled location inputs; it is not evidence of actual road driving. Original screenshots, raw JSON reports and executable test scripts should be preferred when verifying a result.

## 7. Technical document directory

| Document | One-line purpose |
| --- | --- |
| [architecture.md](architecture.md) | System layers, component responsibilities, request flow, database relationships and trust boundaries |
| [ai-design.md](ai-design.md) | Model selection, prompt/version strategy, structured schema, tool registry, deterministic constraints and failure handling |
| [advanced-capabilities.md](advanced-capabilities.md) | Scope and evidence for the two selected advanced AI engineering capabilities |
| [api-reference.md](api-reference.md) | REST endpoints, request validation, examples, session context and error contracts |
| [evaluation-results.md](evaluation-results.md) | Expected versus observed test outcomes, latency/token observations, failure history and evidence |
| [security-privacy.md](security-privacy.md) | Server-side validation, authorization, secrets, data retention, deletion, safeguards and production gaps |
| [known-limitations.md](known-limitations.md) | Honest prototype boundaries and prioritized future improvements |
| [mapping-provider-decision.md](mapping-provider-decision.md) | Cost-conscious mapping-provider decision, trade-offs and rationale |
| [provider-validation.md](provider-validation.md) | Recorded geocoding, nearby-place and routing-service validation |
| [development-log.md](development-log.md) | Implementation milestones, debugging discoveries, Git history and development lessons |
| [ai-assistance.md](ai-assistance.md) | Transparent AI use and the developer's contributions to logic, code, cost decisions, debugging and verification |

## 8. Review notes: important limitations and database scope

- **No live traffic feed:** Routes and ETAs use provider estimates and estimated stop times. Actual congestion, delays, road closures and arrival times are not guaranteed.
- **GPS:** Position-quality checks and rerouting were demonstrated using labeled GPS simulation. No comprehensive real-road testing or navigation safety certification is claimed.
- **Database:** The functional trip-history workflow primarily uses sessions, trips and stops. Users, preferences and evaluation_events are schema foundations for possible future extensions; the current evaluation reports are JSON artifacts.
- **AI:** Schema validation and controlled tools reduce unsupported actions and fabricated route risk, but cannot guarantee perfect interpretation.
- **Cost and deployment:** Cost-conscious development options were selected; actual billed cost was not measured. Production security, retention automation and broader testing remain future work.

For reproduction, follow the root [README](../README.md). For detailed limitations, refer to [Known limitations](known-limitations.md).
