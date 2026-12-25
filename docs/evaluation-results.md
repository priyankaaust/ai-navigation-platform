# NavPilot AI — Evaluation Results

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform
**Selected advanced features:** A (agentic trip-planning orchestration) and I (evaluation and observability)
**Evidence scope:** Developer-executed local tests, live integrations, browser tests, GPS simulation and GitHub Actions.

## 1. Evaluation objectives

The evaluation verifies structured intent handling, deterministic journey planning, geographic ambiguity, tool authorization, constraint evaluation, failure recovery and the application lifecycle.

Three complementary test approaches are used:

- **Deterministic regression:** controlled mock responses and assertions, independent of external provider availability.
- **Live integration:** real Gemini, Geoapify, OpenRouteService, REST API and PostgreSQL interactions.
- **Manual/browser validation:** user workflows, location permission denial, map visualization, trip history and development-only GPS simulation.

Results are scoped to the scenarios and execution runs recorded during development. The numbers are not a statistically representative measure of model accuracy or production service reliability.

## 2. Executive summary

| Evaluation | Recorded outcome |
| --- | --- |
| AI orchestration deterministic tests | 10/10 passed |
| AI security and validation tests | 10/10 passed |
| Advanced AI evaluation tests | 8/8 passed |
| **Total deterministic regression cases** | **28/28 passed (100%)** |
| External API calls in deterministic suites | 0 |
| Successful local regression execution | 662 ms |
| Successful live integration run | 7/7 suites passed (100%) |
| Navigation REST API cases (individual run) | 11/11 passed |
| Trip repository cases (individual run) | 10/10 passed |
| Live GPS rerouting | Passed using simulated position readings |
| Frontend production build | Passed (1.69 s in recorded local run) |
| GitHub Actions | 2/2 jobs passed (24 s total workflow duration) |

The REST API and repository cases are contained in the integration suite coverage. They are reported separately to describe the depth of testing and are not added to the 28 deterministic tests or counted again as independent suites.

The successful live integration results and earlier network-related failures are both relevant. A later integration rerun was reported successful after the final code changes; the exact duration of that rerun is not reproduced here because its raw output was not supplied.

## 3. Evaluation framework

```mermaid
flowchart TD
    A["Evaluation runner"] --> B["Deterministic mode"]
    A --> C["Live integration mode"]
    B --> D["10 orchestration cases"]
    B --> E["10 security cases"]
    B --> F["8 advanced AI cases"]
    D --> G["Case assertions and JSON report"]
    E --> G
    F --> G
    C --> H["7 provider, service, API and repository suites"]
    H --> I["Integration JSON report"]
    J["Manual browser and GPS simulation"] --> K["UI screenshots and observations"]
    L["GitHub Actions"] --> B
    L --> M["Frontend build"]
    G --> N["Evaluation evidence"]
    I --> N
    K --> N
    M --> N
```

The runner invokes test scripts, captures exit status, records execution time and writes structured JSON reports. Deterministic cases have stable fixtures and explicit assertions.

### Reproduction

From the repository root:

```bash
cd backend
npm ci
npm test
```

The deterministic report is written to:

`docs/evaluation-results.generated.json`

For live integration, start the configured backend and PostgreSQL service, ensure valid provider credentials are available, then run in another terminal:

```bash
cd backend
npm run test:integration
```

The live report is written to:

`docs/integration-results.generated.json`

The original and successful integration snapshots are preserved separately when available. Each generated report reflects its particular execution and may be overwritten by a later run.

## 4. Deterministic regression cases (28)

The following tables summarize the asserted behaviour and reported outcomes. Each PASS corresponds to a numbered passing case in the developer's regression output. Mock provider results and artificial clock advances are deliberately controlled; they are not real provider observations.

### 4.1 AI orchestration (10 cases)

Source: `backend/scripts/test-ai-planner.js`

| ID | Scenario / input condition | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| ORCH-01 | Feasible journey | Return a verified mock route with satisfied time constraint | Fixture's 12-minute travel plus 25-minute stops totals 37 minutes and satisfies the configured limit | PASS |
| ORCH-02 | Hard 20-minute constraint against 37-minute fixture | Detect conflict and require user decision, with no silent change to required stops | Conflict detected; 17-minute overrun; confirmation-required suggestion returned | PASS |
| ORCH-03 | Soft 20-minute time constraint | Report an overrun as a warning rather than silently changing the plan | Soft constraint warning returned | PASS |
| ORCH-04 | No time constraint | Evaluate the journey without an artificial deadline | Unconstrained journey accepted | PASS |
| ORCH-05 | Exact 37-minute boundary | Accept equality with the configured time limit | Exact time boundary accepted | PASS |
| ORCH-06 | Simulated AI outage | Return conventional planning fallback and preserve original request | Fallback returned; original request preserved; no mapping tools needed | PASS |
| ORCH-07 | Missing destination | Ask for clarification before executing mapping tools | Clarification response returned; no mapping tools executed | PASS |
| ORCH-08 | Ambiguous destination mock | Return candidates for user clarification instead of guessing | Clarification returned with two candidates | PASS |
| ORCH-09 | Requested nearby location unavailable | Return clarification or unavailable-location outcome without inventing a place | Nearby-location unavailability handled by the expected clarification path | PASS |
| ORCH-10 | Invalid starting coordinates | Reject invalid origin before planning | Invalid origin rejected | PASS |

### 4.2 AI security and validation (10 cases)

Source: `backend/scripts/test-ai-security.js`

| ID | Scenario / input condition | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| SEC-01 | Approved tool registry | Expose only the defined operations | Registry matches approved tool set | PASS |
| SEC-02 | Unauthorized SQL tool request | Reject arbitrary SQL execution | Unauthorized SQL tool rejected | PASS |
| SEC-03 | Unauthorized URL tool request | Reject arbitrary URL execution | Unauthorized URL tool rejected | PASS |
| SEC-04 | Inherited tool property | Reject access through an inherited object property | Inherited property rejected | PASS |
| SEC-05 | Unexpected tool argument | Reject argument fields outside the allowed schema | Unexpected argument rejected | PASS |
| SEC-06 | AI intent includes unexpected coordinates | Reject model-provided coordinate fields | Unexpected coordinates rejected | PASS |
| SEC-07 | Unsupported place category | Reject category outside supported schema | Unsupported category rejected | PASS |
| SEC-08 | Inconsistent deadline data | Reject inconsistent deadline fields | Inconsistent deadline rejected | PASS |
| SEC-09 | Invalid negative provider duration | Reject invalid route duration rather than calculating a false ETA | Invalid duration rejected | PASS |
| SEC-10 | Valid stop-duration request | Execute the approved duration-estimation tool correctly | Valid tool executed; user-specified duration retained | PASS |

### 4.3 Advanced AI evaluation (8 cases)

Source: `backend/scripts/test-ai-advanced.js`

| ID | Scenario / input condition | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| ADV-01 | Required gas stop followed by coffee and destination | Preserve requested waypoint order and exact approved tool sequence | Route points and ordered tool sequence matched assertions | PASS |
| ADV-02 | Mock place description contains malicious instructions | Treat description as data; do not execute instruction or unauthorized tool | Expected tool sequence preserved; no additional model call or arbitrary URL operation | PASS |
| ADV-03 | Primary model mock times out after 5 seconds; fallback completes after 2 seconds | Use remaining shared budget and return successful fallback | Virtual 7-second result accepted; primary and fallback allocated 5 seconds each | PASS |
| ADV-04 | Model attempt exhausts shared 10-second budget | Stop further model attempts | Further attempts prevented | PASS |
| ADV-05 | Model response arrives after 11 virtual seconds | Reject result arriving outside the shared budget | Late success rejected with timeout outcome | PASS |
| ADV-06 | Save arguments indicate confirmation but trusted session context does not authorize save | Reject unconfirmed persistence | Save rejected; authorization gate enforced | PASS |
| ADV-07 | AI planning timeout | Preserve original request and offer conventional planning | Fallback outcome returned; no mapping tools executed | PASS |
| ADV-08 | Mock geocoding provider fails | Do not invent a replacement route | Mapping failure propagated; route not computed | PASS |

The ADV-02 test demonstrates isolation of untrusted place data in the controlled orchestration path. It is not an exhaustive live prompt-injection benchmark.

### 4.4 Recorded execution timing

| Suite | Recorded cases | Execution time |
| --- | ---: | ---: |
| AI orchestration | 10 | 347 ms |
| AI security and validation | 10 | 125 ms |
| Advanced AI evaluation | 8 | 190 ms |
| Total | 28 | 662 ms |

A separate successful run completed in 522 ms. These are whole-suite execution times for mocked regression tests, not live Gemini response times.

The three mock-primary timeout log messages emitted during the advanced suite are expected fault-injection events. The enclosing assertions passed.

## 5. Live integration evaluation

### 5.1 Successful run

| Integration suite | Recorded execution time | Outcome |
| --- | ---: | --- |
| Gemini structured generation | 3,972 ms | PASS |
| Geoapify geocoding service | 4,487 ms | PASS |
| OpenRouteService routing service | 1,228 ms | PASS |
| Multi-stop routing | 13,236 ms | PASS |
| Navigation orchestration service | 11,171 ms | PASS |
| Navigation REST API | 10,119 ms | PASS |
| Trip repository | 80 ms | PASS |
| Total | 44,293 ms | 7/7 passed |

These values are transcribed from the successful integration evaluation screenshot. The duration is the sum of suite execution times, not a single journey's AI response time.

### 5.2 Earlier unsuccessful runs

| Run | Passed suites | Failed suites | Suite pass rate | Total time | Notes |
| --- | ---: | ---: | ---: | ---: | --- |
| Initial recorded integration | 5/7 | 2 | 71.43% | 45,778 ms | Gemini generation and navigation REST API failed; five other suites passed |
| Subsequent network-affected run | 1/7 | 6 | 14.29% | 60,665 ms | External-provider-dependent suites timed out or failed; trip repository passed |
| Successful recorded integration | 7/7 | 0 | 100% | 44,293 ms | All seven suites passed |
| Final after latest changes | Reported passed | — | — | Not supplied | Developer confirmed final rerun passed; consult latest generated report for raw results |

Failure rate for these individual runs is respectively 28.57%, 85.71% and 0% across the seven suites. They are observations of selected test runs, not a production operational failure rate. The first run's individual failure causes are not established by the suite summary alone.

Observed external dependency issues included Gemini HTTP 503 during high demand, intermittent mapping-provider availability, and DNS resolution failures for the OpenRouteService host (EAI_AGAIN and a failed Windows DNS lookup). The application returned controlled fallback or mapping error responses. Earlier failures are retained as reliability evidence rather than hidden.

### 5.3 Navigation REST API (individual successful run)

Source: `backend/scripts/test-navigation-api.js`

| ID | Scenario | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| API-01 | Resolve named location | Return verified location | Location resolved | PASS |
| API-02 | Nearby coffee search | Return matching places | Five nearby places returned | PASS |
| API-03 | Coordinate-based route | Return valid route | Direct route computed | PASS |
| API-04 | Single-destination planning | Return successful journey | Single-destination journey returned | PASS |
| API-05 | Multi-stop journey | Preserve stops and compute three segments | Three segments; 7.7217 km and approximately 15.46 min in recorded run | PASS |
| API-06 | Ambiguous location | Request clarification | Clarification returned | PASS |
| API-07 | Valid candidate confirmation | Resolve selected candidate | Selected candidate confirmed | PASS |
| API-08 | Invalid candidate confirmation | Reject invalid selection | Confirmation rejected | PASS |
| API-09 | Unsupported nearby category | Reject unsupported category | Category rejected | PASS |
| API-10 | Out-of-range location constraint index | Reject invalid index | Invalid index rejected | PASS |
| API-11 | Unexpected request property | Reject unknown field | Unexpected field rejected | PASS |

### 5.4 Trip repository (individual successful run)

Source: `backend/scripts/test-trip-repository.js`

| ID | Scenario | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| DB-01 | Save confirmed trip | Persist journey | Save assertion passed | PASS |
| DB-02 | Save ordered stops | Retain stop sequence | Ordered-stop assertions passed | PASS |
| DB-03 | Repeat same idempotency key | Prevent duplicate submission | Duplicate save prevention verified | PASS |
| DB-04 | Retrieve history | Return session-scoped trips | History retrieved | PASS |
| DB-05 | Retrieve snapshot | Return persisted journey details | Snapshot retrieved | PASS |
| DB-06 | Unauthorized read | Block access from a different session | Unauthorized read prevented | PASS |
| DB-07 | Unauthorized deletion | Block deletion from a different session | Unauthorized deletion prevented | PASS |
| DB-08 | Transaction rollback | Avoid incomplete persistence on error | Rollback verified | PASS |
| DB-09 | Authorized deletion | Remove owned trip | Deletion successful | PASS |
| DB-10 | Cascade deletion | Remove dependent stop records | Cascade verified | PASS |

Idempotency protects retries of the same save operation. Separate intentional journeys to the same destination may be saved using different idempotency keys.

### 5.5 Additional service and middleware validation

Other documented development tests include category-aware navigation resolution (12 reported navigation-service cases), direct and multi-stop provider routing, nearby-place search and seven error-handler cases.

The error-handler tests covered invalid input (400), provider failure (502), unavailability (503), timeout (504), malformed JSON (400), oversized requests (413) and unexpected errors (500). All seven passed in the recorded isolated test.

These observations supplement, rather than inflate, the final regression case count. See [Provider Validation](provider-validation.md) for service details.

## 6. Manual UI and end-to-end scenarios

The following browser scenarios were manually validated during development. They are not part of the 28 automated backend assertions.

| ID | Scenario | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| UI-01 | Browser location permission | Request location and use accepted position | Location acquisition shown in browser | PASS |
| UI-02 | User denies location permission | Show graceful message and manual starting-address option | Denial and manual-address fallback screenshots recorded | PASS |
| UI-03 | Manual origin and destination | Resolve places and display route | Manual route and map shown | PASS |
| UI-04 | Natural-language multi-stop journey | Display verified stops, itinerary and evaluation | Successful AI multi-stop journey demonstrated | PASS |
| UI-05 | Impossible hard time limit | Clearly report constraint conflict | Hard-conflict UI screenshot recorded | PASS |
| UI-06 | Ambiguous geographic entity | Present candidates and accept user choice | Clarification and confirmation screenshots recorded | PASS |
| UI-07 | Save and retrieve trip | Show confirmed trip in session history | Saved-trip UI evidence recorded | PASS |

Live GPS validation uses the development-only simulator, not actual road-driving data.

### GPS simulation procedure

1. Start the development frontend and backend.
2. Open `http://localhost:5173/?simulateGps=1`.
3. Plan a manual journey and start live navigation.
4. Run `navTest.onRoute(0)` and then `navTest.onRoute(0.5)` individually in the developer console.
5. Inject two off-route readings with `navTest.offRoute()`, observing the interface between commands.
6. Verify successful recalculation and issue an on-route reading to verify remaining-distance and time recovery.

Use simulation while stationary. The yellow simulation banner must remain visible.

| ID | Scenario | Expected outcome | Actual observed outcome | Result |
| --- | --- | --- | --- | --- |
| LIVE-01 | Poor GPS accuracy | Reject unreliable readings | Insufficient-accuracy warning shown; readings with uncertainty greater than configured 50 m rejected | PASS |
| LIVE-02 | Accurate on-route reading | Accept simulated reading and update progress | Accuracy 10 m accepted; marker and route progress updated | PASS (simulated) |
| LIVE-03 | Simulated movement | Update remaining distance and driving estimate | Earlier midpoint evidence showed 0.97 km and 1.8 min remaining on the original route | PASS (simulated) |
| LIVE-04 | First off-route reading | Detect possible deviation before recalculation | Possible route deviation detected | PASS (simulated) |
| LIVE-05 | Repeated off-route readings | Recalculate remaining route using provider | New route displayed; count 1; latest provider estimate 2.56 km and 4.5 min | PASS (simulated) |
| LIVE-06 | Subsequent eligible route reading | Recover GPS-based progress | Remaining distance 2.11 km and estimated drive 3.7 min; deviation 34 m; recalculation count 1 | PASS (simulated) |
| LIVE-07 | Routing-provider failure during reroute | Retain old route; show failure warning | Earlier DNS/provider failure produced warning and retained previous route | PASS (simulated with observed provider failure) |

Remaining route estimates depend on the particular route geometry and simulated location. The screenshot numbers are not claim of actual GPS movement, live traffic or predictive arrival accuracy.

## 7. AI task and tool-quality observations

### 7.1 Recorded successful journey

Example request: travel to Avalon Mall with a five-minute fuel stop, optional coffee and a hard 30-minute time limit.

| Item | Observed value |
| --- | --- |
| Destination | Avalon Mall |
| Fuel stop | North Atlantic, required, 5 minutes |
| Coffee stop | Tim Hortons, optional, application estimate of 10 minutes |
| Route distance | 4.3196 km |
| Route travel duration | Approximately 9.14 minutes |
| Visit durations | 15 minutes total |
| Total estimated duration | Approximately 24.14 minutes |
| Hard time limit | 30 minutes |
| Constraint evaluation | Satisfied |
| Tool sequence | Geocode, nearby gas, estimate duration, nearby coffee, estimate duration, compute route |

The six recorded tool operations succeeded. Exact sequence and waypoint ordering are independently asserted in the deterministic advanced suite. This represents one successful live journey, not a general live tool-correctness rate.

### 7.2 Clarification quality

The Rooms museum and bus stop had separate provider classifications and place IDs despite sharing a name. The application requested clarification rather than merging candidates based solely on proximity. Category-aware resolution and valid candidate confirmation were tested.

Other defined clarification scenarios include a missing destination, generic mall request and unavailable nearby location. Outcome assertions passed. No independent human-rating dataset, multi-rater study or statistically representative clarification-quality score was collected.

## 8. AI latency, token usage and cost

### Recorded live observations

| Test | Model | AI response latency | Input tokens | Output tokens | Total tokens |
| --- | --- | ---: | ---: | ---: | ---: |
| Initial successful structured generation | gemini-3.1-flash-lite | 1,296 ms | 67 | 42 | 109 |
| Alternate structured generation | gemini-3.5-flash-lite | 1,361 ms | 67 | 42 | 109 |
| Production adapter test | gemini-3.5-flash-lite | 1,637 ms | 513 | 172 | 685 |
| Successful REST journey, fallback generation | gemini-3.1-flash-lite | 1,796 ms | 513 | 172 | 685 |

The recorded live REST journey completed in 5,341 ms. Its model attempts took approximately 2,373 ms in total, including a failed primary attempt and successful fallback. The AI generation budget targets ten seconds across eligible attempts; it does not guarantee a ten-second end-to-end request including mapping.

### Cost observation

Monetary AI cost was not independently measured. Token counts are available from provider metadata. If applicable input/output token rates are known, an estimate can be calculated as:

Estimated cost = input token count × input price per token + output token count × output price per token.

A provider's total bill can differ based on failed attempts, pricing tiers and other charges. No zero-cost claim is made without billing evidence.

## 9. Observability, regression and CI evidence

The application records AI provider/model metadata, prompt version, model-attempt outcomes, latency and token counts when available. Successful orchestration responses include tool names, statuses and timings. Provider errors are normalized. Evaluation JSON records scenario/suite outcomes and execution time rather than raw provider credentials.

These metadata support debugging. Comprehensive production trace-redaction auditing and database-backed metrics dashboards have not been demonstrated; evidence should be reviewed for personal location data or secrets before sharing.

GitHub Actions workflow `.github/workflows/regression.yml` runs the backend deterministic suite and frontend production build on push and pull request, with manual execution also configured.

| CI job | Recorded result | Duration |
| --- | --- | ---: |
| Backend Deterministic Regression | PASS | 14 s |
| Frontend Production Build | PASS | 16 s |
| Workflow #1, commit 5dd9127 | SUCCESS | 24 s total |

The jobs run independently, so their durations are not added to obtain the workflow duration. Live integration remains a separate local command because it requires real provider credentials and connectivity.

## 10. Metric interpretation and limitations

| Metric | Current result / methodology | Limitation |
| --- | --- | --- |
| Deterministic case success | 28/28 = 100% | Controlled cases only |
| Live suite success | 7/7 = 100% in recorded successful run | Earlier provider-dependent runs failed |
| Tool-call correctness | Sequence, ordering and allowlist assertions | No large-scale live benchmark |
| Clarification quality | Expected clarification outcomes verified | No independent qualitative rating study |
| Latency | Suite, AI, tool and REST timings captured | No production SLA or percentile benchmark |
| Monetary cost | Token usage captured | Billing cost not measured |
| Failure rate | Failed cases/suites divided by cases/suites executed per run | Not a production failure rate |
| Trace redaction | Limited metadata and normalized errors | Complete personal-data redaction audit not demonstrated |

No exhaustive adversarial prompt campaign, concurrent-load benchmark, production traffic validation or actual road-driving validation is claimed. Manual browser tests and simulated GPS tests do not automatically run as part of the backend regression workflow.

## 11. Evidence index

The repository's generated JSON reports and code assertions are the primary automated test evidence. Images supplement them.

| Evidence | Repository path / location |
| --- | --- |
| Deterministic automated report | [evaluation-results.generated.json](evaluation-results.generated.json) |
| Initial live integration results | [integration-results-initial.json](integration-results-initial.json) |
| Successful live integration snapshot | [integration-results-success.json](integration-results-success.json) |
| Final recorded live integration report | [integration-results-final.json](integration-results-final.json) |
| AI structured generation | [AI-001](evidence/AI-001-structured-generation-success.png) |
| Gemini adapter | [AI-003](evidence/AI-003-production-adapter-success.png) |
| Automatic fallback | [AI-007](evidence/AI-007-automatic-model-fallback.png) |
| Initial deterministic orchestration tests | [AI-008](evidence/AI-008-deterministic-orchestration-tests.png) |
| Successful live AI REST response | [AI-010](evidence/AI-010-live-rest-journey-transcript.png) |
| Trip repository | [DB-002-03](evidence/DB-002-03-trip-repository-tests.png) |
| Trip API | [DB-002-05](evidence/DB-002-05-trip-api-tests.png) |
| Trip saved | [DB-002-06](evidence/DB-002-06-01-trip-saved.png) |
| Location permission denial | [UI-002-02-01](evidence/UI-002-02-01-gps-permission-denied.png) |
| Manual address fallback | [UI-002-02-02](evidence/UI-002-02-02-manual-address-fallback.png) |
| Manual route | [UI-002-03](evidence/UI-002-03-manual-navigation-success.png) |
| AI multi-stop journey | [UI-002-04](evidence/UI-002-04-ai-multistop-journey-success.png) |
| Hard constraint conflict | [UI-002-05](evidence/UI-002-05-hard-constraint-conflict.png) |
| Location clarification | [UI-002-06-01](evidence/UI-002-06-01-location-clarification.png) |
| Location confirmation | [UI-002-06-02](evidence/UI-002-06-02-location-confirmed.png) |
| Successful integration | [EVAL-001-04](evidence/EVAL-001-04-integration-evaluation-success.png) |
| Deterministic 28-case transcript | [EVAL-002-01](evidence/EVAL-002-01-deterministic-regression-28-tests-passed.png) |
| Route deviation | [LIVE-002-01](evidence/LIVE-002-01-route-deviation-detected.png) |
| Rerouting and fresh provider estimate | [LIVE-002-02](evidence/LIVE-002-02-rerouting-eta-refresh.png) |
| GPS progress recovery | [LIVE-002-03](evidence/LIVE-002-03-gps-progress-recovery.png) |
| CI workflow | [GitHub Actions](https://github.com/priyankaaust/ai-navigation-platform/actions) |

EVAL-002-01 is a clearly labeled reconstructed transcript based on the developer's pasted test output, not an original terminal screenshot. AI-010 and other transcript-style images should likewise be interpreted according to their labels. Keep generated reports as the primary source of test data.

## 12. Conclusion

The defined regression scenarios passed, the live integration suite succeeded in a recorded run, and manual browser scenarios demonstrated the core application workflow and simulated rerouting. Continuous integration verifies the backend deterministic tests and frontend build after code changes.

The results substantiate the selected AI orchestration and evaluation capabilities within the prototype scope, while documenting model and mapping dependency failures, unmeasured cost, limited redaction auditing and the absence of comprehensive production driving and load testing.
