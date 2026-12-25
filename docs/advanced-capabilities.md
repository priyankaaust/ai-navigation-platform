# NavPilot AI — Advanced Capabilities

## 1. Selected assessment scope

NavPilot AI focuses on two principal advanced engineering capabilities:

- **Advanced A — Agentic trip-planning orchestrator**
- **Advanced I — Self-checking AI, evaluation and observability**

This document maps the selected capabilities to the implementation and available test evidence. Constraint-aware planning (B) and security controls (J) are also present to a limited extent, but are not claimed as additional fully implemented advanced capabilities.


## 2. Advanced A — Agentic trip-planning orchestrator

### Objective

Convert a free-form travel request into a validated, typed intent and coordinate verified backend tools to produce a multi-stop journey. Keep consequential operations under deterministic server control and recover gracefully when dependencies fail.

### Implementation overview

```mermaid
flowchart TD
    U["Natural-language travel request"] --> A["Gemini adapter and versioned prompt"]
    A --> S["Structured response and Zod validation"]
    S --> P["AI planner service"]
    P --> C{"Clarification required?"}
    C -->|"Yes"| Q["Ask user to clarify"]
    C -->|"No"| T["Approved tool registry"]
    T --> G["Verified geocoding and nearby search"]
    T --> D["Stop-duration estimation"]
    T --> R["Verified route calculation"]
    G --> E["Deterministic constraint evaluation"]
    D --> E
    R --> E
    E --> F["Proposed journey and evaluation"]
    F --> H{"User confirms save?"}
    H -->|"Yes"| DB[("Session-scoped PostgreSQL trip")]
    H -->|"No"| N["No persistence"]

    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef verified fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef decision fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    class A,S,P ai
    class T,G,D,R,E verified
    class C,H decision
    class F,DB,N success
```

### Requirement-to-implementation mapping

| Assessment expectation (paraphrased) | Implementation | Available evidence |
| --- | --- | --- |
| Typed plan from free-form requests | Structured Gemini JSON response checked by Zod | AI-001 / AI-003 structured generation and adapter tests |
| Server-controlled tool use | Planner chooses the approved execution sequence from validated intent | AI-010 live REST journey; EVAL-002 waypoint-order test |
| Tool allowlist and argument validation | Registry rejects unknown names, inherited properties and unexpected arguments | SEC-001 tests 1–6 |
| Verified geographic data | Geoapify and OpenRouteService supply locations and routes; model-generated coordinates are rejected | SVC-001–004; SEC-001 unexpected-coordinate test |
| Bounded retries | Distinct primary/fallback models share a ten-second AI generation budget | AI-007 automatic fallback; EVAL-002 tests 3–5 |
| Explicit confirmation before consequential operations | User-reviewed plan, guarded save operation and no silent removal of required stops | EVAL-002 unconfirmed-save rejection; DB-002 trip persistence |
| Demonstrate multi-step planning | Resolve destination, search intermediate categories, estimate durations and compute route | AI-010 live multi-stop REST response |
| Demonstrate failed-tool recovery | Mapping failures return controlled errors instead of invented routes; active navigation retains previous route on reroute failure; AI outage offers manual planning | EVAL-002 tests 7–8; earlier provider-failure simulation and manual fallback |

The registry supports the documented operations `geocode_place`, `search_nearby_places`, `estimate_stop_duration`, `compute_route` and `save_trip`. The AI model proposes a typed travel intent, and the server determines the permitted sequence; it does not execute arbitrary model-selected code. A proposed journey is not automatically saved.

The implementation does not include a general conversational mid-trip modification system. User confirmation is demonstrated through location clarification, journey saving and the handling of proposed constraint changes, not through voice commands or arbitrary itinerary modifications.

### Demonstration: multi-step planning

Example:

> Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes.

A successful recorded live response returned a North Atlantic fuel stop and a Tim Hortons coffee stop.

| Step | Result |
| --- | --- |
| Intent extraction | Destination, required gas stop, optional coffee stop, hard 30-minute limit |
| Destination resolution | Verified Avalon Mall |
| Nearby search | Verified fuel and coffee locations |
| Duration estimate | Fuel: 5 minutes supplied by user; coffee: 10 minutes estimated |
| Route calculation | Approximately 4.32 km, 9.14 minutes of driving |
| Time evaluation | Approximately 24.14 minutes total; constraint satisfied |
| Persistence | Only after explicit save confirmation |

This is evidence from a specific successful request, not a fixed or guaranteed result for all starting locations.

### Demonstration: recovery

1. In a controlled test, a primary model timeout is simulated.
2. The adapter attempts the fallback only if a distinct fallback is configured and time remains.
3. A late response or exhausted budget is rejected.
4. If the AI service remains unavailable, conventional address entry is offered and the original request is preserved.
5. If a mapping dependency fails, the planner reports an error rather than constructing a fictional route. Active-navigation rerouting has its own recovery path that retains the prior route.

### Principal implementation files

- `backend/src/ai/prompts.js`
- `backend/src/ai/trip-plan.schema.js`
- `backend/src/ai/gemini.adapter.js`
- `backend/src/ai/tool-registry.js`
- `backend/src/ai/constraint-engine.js`
- `backend/src/services/ai-planner.service.js`
- `backend/src/services/navigation.service.js`
- `backend/src/services/geoapify.service.js`
- `backend/src/services/routing.service.js`
- `backend/src/services/trip.service.js`

## 3. Advanced I — Self-checking AI, evaluation and observability

### Objective

Evaluate the planner systematically with repeatable scenarios, adversarial inputs and live integrations. Capture meaningful observations about correctness, latency and failure handling, and run regression checks with code changes.

### Evaluation architecture

```mermaid
flowchart TD
    A["Evaluation framework"] --> D["Deterministic regression"]
    A --> L["Live integration"]
    A --> U["Manual UI and GPS simulation"]
    D --> O["10 AI orchestration cases"]
    D --> S["10 AI security cases"]
    D --> X["8 advanced AI cases"]
    O --> J["JSON reports and assertions"]
    S --> J
    X --> J
    L --> P["7 live provider / API / repository suites"]
    P --> K["Integration JSON report"]
    U --> M["Location denial, ambiguity and rerouting evidence"]
    CI["GitHub Actions on push / pull request"] --> D
    CI --> B["Frontend production build"]
    J --> E["Evaluation results documentation"]
    K --> E
    M --> E

    classDef regression fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef live fill:#ffedd5,stroke:#ea580c,color:#7c2d12
    classDef evidence fill:#dcfce7,stroke:#16a34a,color:#14532d
    class D,O,S,X,CI,B regression
    class L,P,U live
    class J,K,M,E evidence
```

### Assessment scenario coverage

| Scenario category (paraphrased) | Test evidence | Outcome |
| --- | --- | --- |
| Ambiguity | AI orchestration case 8; The Rooms and Bannerman Park clarification tests | Passed in defined cases |
| Multi-stop ordering | Advanced AI case 1; navigation and routing integration suites | Passed |
| Impossible deadline | AI orchestration hard constraint case 2 and soft constraint case 3; hard-conflict UI evidence | Passed |
| Malformed tool/provider output | Security case 9 rejects invalid provider duration; unexpected arguments and schema fields rejected | Passed for tested malformed values, not exhaustive provider-response validation |
| Hallucination attempts | Security case 6 rejects unexpected AI coordinates; Advanced AI case 8 prevents route fabrication after mapping failure | Passed for controlled cases |
| Model timeout | Advanced AI cases 3–5 and 7 | Passed using mock timeout and virtual elapsed-time cases |
| Location denial | UI-002-02-01 and UI-002-02-02 | Permission denial and conventional address fallback manually validated |
| Route changes | LIVE-002 screenshots and earlier provider-failure evidence | Off-route detection, simulated rerouting and recovery manually validated |
| Untrusted place content | Advanced AI case 2 | Malicious place description remains data; no arbitrary tool executed in controlled test |
| Unauthorized operations | Security cases 2–5 and Advanced AI case 6 | Passed |

Location denial and route changes are covered by manual browser evidence, not by the 28-case backend automated regression total. The automated suites cover controlled backend behaviour; the manual tests exercise the frontend and simulated navigation lifecycle.

### Verified regression results

| Suite | Cases passed |
| --- | ---: |
| AI orchestration | 10/10 |
| AI security and validation | 10/10 |
| Advanced AI evaluation | 8/8 |
| Total deterministic cases | **28/28** |

- Deterministic assertion pass rate: 100% for the defined 28 cases.
- External API calls: 0.
- A recorded successful local regression run: 662 milliseconds.
- A successful live integration run: 7/7 suites passed.
- Frontend production build: passed, including a recorded 1.69-second local build.
- GitHub Actions workflow #1 for commit 5dd9127: both jobs succeeded; total workflow duration 24 seconds.

Provider-dependent tests previously failed during observed network and service disruption. Retaining unsuccessful results alongside successful results provides more honest evidence than reporting only the final pass rate.

### Observability and metric coverage

| Requested metric | Available implementation and evidence | Qualification |
| --- | --- | --- |
| Task success | Expected/actual assertions and generated pass/fail reports | 28/28 controlled cases; not population-level model success |
| Tool correctness | Assertions for exact permitted sequence, waypoint order and rejected tools/arguments | Verified on defined fixtures; no exhaustive live tool accuracy benchmark |
| Clarification quality | Missing-destination and ambiguity outcomes verified | Qualitative outcome checks, not human-rated quality scores |
| Latency | Model metadata, tool durations, regression and integration execution timing | Recorded observations, not percentile performance or SLA |
| Cost | Model input and output token counts | Actual monetary cost not measured; no billing-rate estimate claimed |
| Failure rate | Suite/case pass and fail counts and model-attempt outcomes | Scoped to observed test runs; no production operational failure rate |
| Redacted traces | Tool names, status, timings and normalized errors; no API keys in documented trace examples | Metadata are limited, but complete production redaction/retention auditing has not been demonstrated |
| Regression execution | GitHub Actions runs on push and pull request; also supports manual dispatch | Verified successful workflow; not a claim that every possible UI journey runs on each push |

This feature provides a working evaluation framework and observable results. Some assessment metrics are only partially measured: clarification quality has no independent rating dataset, monetary cost is unmeasured, and comprehensive trace-redaction auditing has not been performed. These limitations should be disclosed rather than representing all metrics as fully instrumented.

### Commands and source files

Run deterministic regression:

```bash
cd backend
npm test
```

Run live integration with configured credentials, local backend and database available:

```bash
cd backend
npm run test:integration
```

Main implementation:

- `backend/scripts/test-ai-planner.js`
- `backend/scripts/test-ai-security.js`
- `backend/scripts/test-ai-advanced.js`
- `backend/scripts/run-evaluation.js`
- `.github/workflows/regression.yml`

Artifacts:

- [Evaluation results](evaluation-results.md)
- [Deterministic JSON report](evaluation-results.generated.json)
- [Initial integration JSON report](integration-results-initial.json)
- [Successful integration JSON report](integration-results-success.json)
- [Evidence directory](evidence/)

The full scenario-level expected and actual outcomes belong in the evaluation results document. The CI workflow uses mocked deterministic dependencies and does not require real AI or mapping credentials.

## 4. Acceptance scenarios and demonstration plan

The assessment requires at least two relevant acceptance scenarios, not every scenario in the brief. The following are selected for this prototype.

| Scenario | Proposed demonstration | Evidence and status |
| --- | --- | --- |
| Ambiguous destination | Request a generic mall or resolve The Rooms and distinguish the museum from the bus stop | Prior ambiguity and user-confirmed location tests passed; provider candidates may vary |
| Constraint conflict | Plan a journey with stops and an impractically short hard travel limit | AI orchestration and UI hard-conflict checks passed |
| Model/provider outage | Demonstrate deterministic timeout and offline recovery tests; show conventional address fallback | Controlled tests passed; real provider outages were observed |
| Untrusted place content | Explain and run the controlled malicious-description regression case | Passed in mock fixture; not a live adversarial model campaign |

The principal video demonstrations are the first two acceptance scenarios, supported by the model/provider failure and security tests. A normal successful multi-stop journey should also be shown as core functionality. Use actual live data when available and explicitly label mocks and GPS simulation.

## 5. Additional advanced capabilities and future design

The two selected advanced features are A and I. The remaining capabilities below describe partial work or possible extension designs, not promises of completed functionality.

| Capability | Current implementation or future extension |
| --- | --- |
| B — Constraint-solving and multi-objective optimization | **Partial.** Hard/soft time constraints, requested stop order, required/optional stops and deterministic durations work. Future: compare candidate routes, detours, cost, accessibility, hours and energy objectives with a deterministic optimizer. |
| C — Conversational voice | **Not implemented.** A future speech adapter could supply text to the same validated planner; confirmation and non-driving touch alternatives would remain required. |
| D — Persistent personalization | **Partial foundation.** Session trip history and preference schema exist. Future: explicit preference editing, relevance-based retrieval and deletion. No registered-user personalization is claimed. |
| E — Predictive ETA and uncertainty | **Partial foundation.** Route-provider estimates and GPS progress refresh exist. Future: reproducible historical/traffic data, calibrated uncertainty ranges and evaluation against observed journeys. |
| F — Event/disruption intelligence | **Not implemented.** Ordinary GPS deviation rerouting is present but is not proactive event intelligence. Future: verified event feeds or clearly labelled simulated closures and impact comparison. |
| G — Multimodal scene understanding | **Not implemented.** Future: vision adapter with uncertain extraction, user confirmation and trusted mapping/rule precedence. |
| H — Retrieval-augmented local knowledge | **Not implemented.** Future: curated retrieval store, source citations, freshness checks and abstention on missing evidence. |
| J — AI security and prompt-injection resistance | **Partial.** Allowlisting, validated arguments, session ownership, rate limits, secret handling and controlled injection tests exist. Broader adversarial evaluation and detailed database privilege/redaction audits remain future work. |

## 6. Engineering decisions and trade-offs

| Decision | Benefit | Limitation |
| --- | --- | --- |
| Use LLM for intent only | Reduces fabricated geographic outputs and uncontrolled execution | Intent extraction can still be wrong |
| Use structured schemas | Rejects malformed output before downstream use | Schema validity alone does not prove semantic correctness |
| Use deterministic tool execution | Predictable ordering and trust boundaries | Constrained flexibility compared with an unrestricted agent |
| Bounded model fallback | Improves recovery without unlimited retries | Both models may fail; mapping adds additional latency |
| Use dependency injection and mocks | Reliable regression without API quotas or outages | Mocks cannot prove actual provider connectivity |
| Separate live integration | Verifies real services | Network-dependent and not reliably repeatable |
| Require save confirmation | Preserves user control | Does not implement arbitrary conversational mid-trip edits |
| Record token and latency observations | Supports transparent evaluation | No verified monetary cost or statistical latency benchmark |

## 7. Related documentation

- [README](../README.md)
- [System Architecture](architecture.md)
- [AI Design](ai-design.md)
- [Evaluation Results](evaluation-results.md)
- [API Reference](api-reference.md)
- [Security and Privacy](security-privacy.md)
- [Known Limitations](known-limitations.md)
- [Development Log](development-log.md)
- [AI Assistance Disclosure](ai-assistance.md)

The evidence documents a functional prototype within the selected scope. Implementation status and actual test observations are separated from future designs; no production readiness, official assessment score, universal AI accuracy or real-driving safety certification is claimed.
