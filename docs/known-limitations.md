# NavPilot AI — Known Limitations and Future Improvements

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform
**Scope:** Functional local development prototype, with validated AI orchestration, session-scoped trip history, live-navigation simulation and automated evaluation.

## 1. Purpose

NavPilot AI demonstrates how a language model can interpret natural-language travel requests while deterministic backend services validate the intent, retrieve real geographic information, calculate routes and evaluate journey constraints.

The prototype deliberately prioritizes correctness, transparent failure handling and reproducibility over providing every capability of a commercial navigation product. This document distinguishes implemented functionality, observed limitations and proposed future work. Future improvements are not represented as available features.

## 2. Current capability and validation summary

| Capability | Current state | Important qualification |
| --- | --- | --- |
| Manual journey planning | Implemented and tested | Depends on geographic provider availability |
| Natural-language planning | Implemented and tested | Supported structured intent; interpretation can still be incorrect |
| Place clarification | Implemented and tested | Depends on provider candidate quality |
| Multi-stop routing | Implemented and tested | Preserves supported waypoint order; no general optimization claim |
| Hard and soft time constraints | Implemented and tested | Based on estimated travel and visit durations |
| AI model fallback | Implemented and tested | Cannot guarantee availability of either model |
| Browser location permissions | Implemented and tested | Accuracy depends on device and location services |
| Live location updates and route recalculation | Implemented and demonstrated through simulation | No comprehensive real-road validation |
| Session-scoped trip history | Implemented and tested | Anonymous session rather than a registered-user identity system |
| Security and validation | Implemented and tested for selected cases | Not a comprehensive penetration test or production audit |
| Automated evaluation | 28/28 deterministic cases passed | Controlled dependencies; not a general accuracy benchmark |
| Live integration | 7/7 suites passed in a recorded successful run | Earlier runs failed during provider/network interruptions |
| Continuous integration | Backend regression and frontend build succeeded | Does not replace live provider or browser testing |

For complete evidence and the distinction between live, deterministic and simulated tests, see [Evaluation results](evaluation-results.md).

## 3. AI interpretation and orchestration

### 3.1 Probabilistic model behaviour

Gemini converts natural-language requests into a structured travel intent. JSON schema constraints and independent Zod validation limit the permitted response shape, but they cannot prove that every valid response correctly represents the user's intentions.

Potential errors include incorrect category selection, missed preferences, misunderstood time phrases, and confusion about whether a stop is required or optional.

Current mitigations:

- Constrained JSON output and independent runtime validation.
- Versioned system instruction and low-variability generation configuration.
- Supported tool allow-list and server-controlled execution.
- Clarification for missing or ambiguous information.
- User review of the resulting journey.
- Deterministic evaluation of supported time constraints.

Future improvements:

- Build a larger labeled natural-language evaluation dataset.
- Test varied phrasing, multilingual input, local place names and ambiguous time expressions.
- Add independent measures of intent accuracy, clarification quality and false acceptance.
- Extend prompt-injection testing to more adversarial real-model inputs.

### 3.2 Bounded AI capabilities

The AI planner is a bounded trip-planning workflow, not a general-purpose autonomous agent. It does not have access to arbitrary shell commands, SQL, external URLs, unrestricted tools or privileged operations.

This is an intentional security decision. Backend code validates and executes operations in the supported workflow rather than delegating consequential decisions entirely to the model.

Conversational multi-turn editing and complex mid-trip instructions are not demonstrated as complete capabilities. A future version could preserve structured journey context, evaluate revisions and ask for confirmation before material changes.

### 3.3 Response-time target and model fallback

The model adapter targets a shared 10-second generation budget across eligible attempts. The configured primary and fallback models are used to improve resilience to transient failures.

This budget is not a guarantee of total journey completion within 10 seconds. Location search, route computation, database access, network overhead and other steps also contribute to end-to-end latency.

Observed during development:

- A Gemini model returned HTTP 503 during a period of high demand.
- A switch to another available configured model restored structured generation.
- Automatic fallback subsequently succeeded in a recorded REST request.
- Deterministic tests verified budget exhaustion, successful bounded fallback and rejection of a late model response.

If eligible AI attempts fail, the application preserves the original request and provides a conventional planning option. Manual mode still depends on the mapping services.

Future improvements include provider-aware health monitoring, latency percentiles, circuit-breaking policies, quota monitoring, and additional provider adapters where justified.

## 4. Geographic data and routing

### 4.1 Dependence on third-party services

NavPilot AI uses Geoapify for place resolution and nearby search, OpenRouteService for routing, and OpenStreetMap-based map tiles for display.

The prototype depends on these services for real geographic data. Provider quotas, data coverage, connectivity, response latency and temporary outages are outside the application's direct control.

During development:

| Observation | Impact | Mitigation and evidence |
| --- | --- | --- |
| Geoapify endpoint returned HTTP 503 | Location search could not complete reliably | Controlled provider-error handling; later live tests succeeded |
| OpenRouteService host resolution failed with EAI_AGAIN / DNS errors | Route recalculation returned HTTP 502 | Previous route retained and failure displayed |
| Live integration runs failed during provider/network disruption | Reduced suite pass rate during those runs | Separate deterministic business tests; successful 7/7 live rerun recorded |
| Gemini returned HTTP 503 or other provider errors | Natural-language planning temporarily unavailable | Bounded model fallback, followed by manual mode when necessary |

Errors should be classified using actual status codes and network diagnostics. A failed request is not automatically evidence of an application defect, nor should all unexplained failures be attributed to the network.

The application must not substitute fictional places, road coordinates or journey durations when mapping results are unavailable.

Future work: provider health checks, appropriate backoff and bounded retries, permitted caching of non-sensitive geographic data, and optional alternative provider adapters subject to licensing and coverage.

### 4.2 Place-data completeness and ambiguity

A provider may return multiple entities with the same or similar names. During development, The Rooms was resolved as distinct museum and bus-stop entities, requiring place-category handling and candidate confirmation.

The application can use expected categories and provider-generated place identifiers to distinguish candidates. Nevertheless, provider coverage may be incomplete, outdated or inconsistent.

A provider result does not independently guarantee accessibility, parking availability, opening hours, user suitability or current availability of products and services. Unsupported preferences should not be represented as verified facts.

Future work: richer place metadata, freshness indicators, clearer candidate comparison and explicit verification of constraints such as accessible parking, opening hours or fuel/charging type where the source supports them.

### 4.3 Route selection and optimization

The current implementation supports ordered intermediate stops, route computation and deterministic time-constraint evaluation. It is not a general-purpose vehicle-routing or multi-objective optimization engine.

The conventional API accepts up to eight named waypoints, a maximum of ten coordinate points for direct routing, and the supported car, cycling and walking routing profiles. These are request-schema limits, not claims of extensive testing for every mode or large itinerary.

Future work could introduce:

- Evaluation of verified alternative routes and stop candidates.
- A bounded search or optimization algorithm when users permit reordering.
- Additional supported constraints such as detour distance, cost, accessibility and route preferences.
- Explainable trade-offs between competing objectives.
- Explicit confirmation before modifying the itinerary or dropping a requested stop.

## 5. Travel-time estimates and scheduling

Estimated total journey time is the provider-calculated travel duration plus user-specified or application-estimated stop durations.

A successful live journey recorded in development had approximately 9.14 minutes of estimated travel time and 15 minutes of estimated stop time, producing a total of 24.14 minutes within a 30-minute hard constraint.

This is a historical test observation, not a guaranteed journey duration or prediction accuracy claim.

| Limitation | Consequence |
| --- | --- |
| Provider-calculated travel estimates | May change due to road, vehicle and environmental conditions |
| Application-estimated stop duration | Actual queues, shopping and parking time may differ |
| No demonstrated real-time traffic fusion | Congestion and road closures are not independently detected |
| Limited time-constraint model | Relative-duration scenarios are verified; comprehensive absolute arrival deadlines, timezone changes and calendar scheduling are not demonstrated |
| No trained predictive ETA system | No statistically validated confidence interval or historical forecasting model |

Hard constraints and soft preferences are distinguished within the supported time model. A hard conflict is reported instead of silently changing required stops or inventing a feasible ETA.

Future work: reliable absolute-time parsing, timezone-aware scheduling, live traffic where available, calibration using consented or synthetic data, and ETA ranges with transparent uncertainty drivers.

## 6. Live navigation and geolocation

### 6.1 GPS accuracy and permissions

Browser geolocation requires permission and depends on the device, environment, operating system and available positioning services. Desktop browsers can return less accurate estimates than mobile devices.

The demonstrated live-navigation configuration accepts readings up to a maximum reported accuracy of 50 meters. Less accurate readings are rejected rather than used uncritically for route progression.

If permission is denied, the user can enter a starting address manually. Manual planning does not provide actual live position updates without suitable location access.

The accuracy threshold is a prototype configuration, not a certified navigation-quality threshold.

### 6.2 Simulation versus real-road testing

A clearly labeled development simulation mode was used to test location updates, movement along the route, deviation detection and subsequent route recalculation while stationary.

Recorded simulation results include:

- Accepted simulated position with 10-meter accuracy.
- On-route progress with zero deviation in one scenario.
- Off-route detection after simulated position changes.
- Successful recalculation with one recorded recalculation count.
- A refreshed provider route estimate of 2.56 km and 4.5 minutes.
- Subsequent GPS-based remaining estimate of 2.11 km and 3.7 minutes after an accepted simulated reading.
- Graceful handling of a failed recalculation during a provider/DNS outage.

The purpose of these tests was to verify the application state transitions and real routing integration using controlled simulated location inputs. The tested GPS movement was not actual road driving.

```mermaid
stateDiagram-v2
    [*] --> PlannedRoute
    PlannedRoute --> Tracking: Start navigation
    Tracking --> Tracking: Accepted on-route reading
    Tracking --> Waiting: Poor accuracy or unavailable reading
    Waiting --> Tracking: Valid reading received
    Tracking --> Deviation: Off-route readings detected
    Deviation --> Recalculating: Recalculation requested
    Recalculating --> UpdatedRoute: Provider succeeds
    Recalculating --> PreviousRoute: Provider fails
    UpdatedRoute --> Tracking
    PreviousRoute --> Tracking: Continue with warning
    Tracking --> [*]: Stop navigation
```

The diagram summarizes the demonstrated conceptual behaviour rather than naming exact hook state variables.

A future production version requires extensive controlled and real-device testing of GPS noise, tunnels, signal loss, overlapping roads, parallel roads, rapid updates, deviations, waypoint completion and lifecycle cleanup. More advanced map matching and uncertainty handling could reduce false detections.

### 6.3 Safety boundary

NavPilot AI is an experimental route-planning prototype. It does not provide certified turn-by-turn guidance, emergency routing, validated road-hazard detection or guaranteed arrival times. It must not be relied on as the sole basis for safety-critical navigation decisions.

Demonstrate simulation while stationary. Users should always follow official road signs and applicable driving rules, rather than treating generated suggestions or provider estimates as instructions that override real-world conditions.

## 7. Persistence, privacy and session limitations

The current implementation uses anonymous browser sessions to associate confirmed journeys with the appropriate history. Users can view and delete saved trips within their session. Repository tests have verified unauthorized access rejection, idempotent saves, transaction rollback and deletion.

| Area | Current limitation / improvement |
| --- | --- |
| Identity | No complete registered-user login, account recovery, MFA or authenticated cross-device history |
| Personalization | Preferences table exists in the schema, but full preference retrieval, editing and memory-based personalization are not demonstrated |
| Session retention | Base schema includes a 24-hour expiry default; automatic deletion of expired sessions and full retention enforcement need verification |
| Temporary proposals | Plan-store lifetime, process-restart behaviour and multi-instance sharing need review before deployment |
| GPS privacy | Continuous GPS trail storage is not intended; full storage and redaction audit remains outstanding |
| Saved trips | Saved snapshots can contain sensitive addresses, geometry and constraints even without continuous tracking |
| Third-party privacy | Mapping and AI providers process necessary request data; their independent retention and deletion policies must be reviewed |
| Records deletion | Application database deletion tested; backup retention and external-provider deletion are separate concerns |

Future work should introduce reliable retention cleanup, independently verified redaction, secure session handling and user-managed long-term preferences where appropriate. Identity registration should be introduced only if required by the product and with appropriate authorization and privacy design.

See [Security and privacy](security-privacy.md).

## 8. Evaluation and observability limitations

The deterministic regression suite, live integrations and browser tests provide complementary evidence. A passing regression test means the specified assertions passed under the inputs and environment tested.

| Metric | Recorded evidence | Limitation |
| --- | --- | --- |
| Deterministic regression | 28/28 cases passed, no external API calls | Not a measure of general model accuracy |
| Live integration | 7/7 suites passed in a successful run | Earlier failures occurred; not a production availability estimate |
| Tool correctness | Allowed operation and argument assertions; ordering and expected traces | No large live benchmark |
| Clarification quality | Expected clarification scenarios demonstrated | No independent human-rating study |
| Latency | AI, tool, REST and suite measurements captured | No sustained throughput, percentile latency or service-level objective |
| Monetary cost | Token usage recorded | Actual billed cost not independently measured |
| Failure rate | Per-run suite outcomes preserved | Not a statistical production reliability rate |
| Privacy logging | Selected metadata-only logs and normalized errors | Trace-redaction audit is not exhaustive |
| GitHub Actions | Backend deterministic regression and frontend build passed | Live provider checks and browser simulation do not run in that workflow |

Earlier live integration results were retained alongside the successful rerun. This distinction avoids concealing provider-dependent outages or presenting deterministic success as proof of live availability.

Future improvement: create systematic evaluation datasets, automated browser tests for GPS denial and rerouting, property-based tests for numeric and geometry boundaries, concurrent-save tests, load testing, human review of clarification usefulness and a repeatable cost-measurement methodology.

## 9. Deployment, scalability and production security

The project currently runs as a local development prototype, with a backend bound to the loopback interface. Public hosting and operation at scale are not demonstrated.

Existing controls include strict validation, Helmet, configured CORS, request-size and rate limits, guarded tools, session-scoped repository operations and environment-based credentials. They are useful prototype controls, not a full public-deployment security guarantee.

Before a production release:

- Configure HTTPS, properly secured cookies and applicable CSRF protections.
- Verify session generation, expiration and authorization enforcement.
- Review database grants and isolate migration privileges.
- Use a managed secret-storage strategy and perform dependency and historical-secret scans.
- Verify that development GPS simulation and debug logging are not exposed in production.
- Implement shared rate-limit and proposal/session state where horizontal scaling requires it.
- Configure monitoring, alerting, backups, recovery procedures and provider budget limits.
- Complete privacy, retention and security reviews.
- Conduct controlled load testing and production-specific integration testing.

The free or development-level provider configuration is not evidence of unlimited free production use. Current quota limits, billing and permitted usage should be checked for the intended deployment. Token usage metadata can support a cost estimate once the applicable rates are known; no actual monetary bill is claimed.

## 10. Additional capabilities outside the demonstrated scope

| Capability | Current status | Potential direction |
| --- | --- | --- |
| Advanced multi-objective route optimization | Partial foundational support through hard/soft time constraints and ordered stops | Verified route alternatives and an explicit optimization model |
| Conversational voice interaction | Not demonstrated | Speech input/output with confirmation, accessibility and safe stationary interaction |
| Persistent personalization | Schema foundation and anonymous trip history only | User-controlled preferences, relevant context retrieval and deletion |
| Predictive ETA with uncertainty | Provider estimates and simulated progress, not a trained predictive model | Calibrated prediction with uncertainty intervals |
| Proactive disruption detection | Off-route GPS detection implemented; external event intelligence not demonstrated | Trusted closure/weather/event feeds with verified evidence |
| Multimodal visual understanding | Not demonstrated | Uncertainty-aware interpretation of submitted images |
| Retrieval-augmented local knowledge | Not demonstrated | Curated sources, provenance, freshness and abstention |
| Broader AI security testing | Selected deterministic controls and injection scenario tested | Live adversarial suite and independent security review |

The two principal advanced engineering capabilities demonstrated by NavPilot AI are validated AI trip orchestration and automated evaluation/observability. The table above describes possible expansion paths, not additional claimed completed features.

## 11. Recommended future development roadmap

Prioritize by risk and engineering value rather than adding as many features as possible.

```mermaid
flowchart LR
    A["Current prototype"] --> B["P1: Reliability and privacy"]
    B --> C["P2: Mobile and navigation quality"]
    C --> D["P3: Advanced planning and prediction"]
    D --> E["P4: Optional multimodal and knowledge features"]

    classDef existing fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef next fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef later fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class A existing
    class B,C next
    class D,E later
```

| Priority | Proposed work | Suggested acceptance criteria |
| --- | --- | --- |
| P1 — Reliability and privacy | Verify session expiry, automated retention, secure cookies, redaction and safe deployment | Expired data follows documented policy; no cross-session leakage; secrets and precise location excluded from public logs |
| P1 — Evaluation | Expand deterministic, live and browser-based scenarios | New regressions reproducible; provider failures classified; browser flows automated |
| P2 — Navigation quality | Mobile validation, accurate progress and more robust map matching | Noise and deviation test cases pass; recalculation avoids unnecessary or conflicting updates |
| P2 — ETA and scheduling | Absolute deadlines, timezone handling and uncertainty indicators | Verified boundary cases and transparent ETA assumptions |
| P3 — Optimization | Evaluate alternative stops and route options | Supported constraints are enforced; recommendations have clear trade-offs and require confirmation for material changes |
| P3 — Observability | Cost accounting, latency distribution and failure monitoring | Repeatable cost reports and latency/failure dashboards |
| P4 — Additional interfaces | Opt-in preferences, voice, multimodal inputs or curated retrieval | Each feature has its own privacy controls, validation and evaluation criteria |

These priorities are recommendations, not a delivery commitment or a requirement to extend the existing prototype immediately. The roadmap should be reassessed using user feedback, risk, provider availability and implementation effort.

## 12. Conclusion

NavPilot AI demonstrates a working AI-assisted navigation architecture with structured intent extraction, verified mapping tools, deterministic time evaluation, session-scoped history, failure recovery and repeatable testing.

Its limitations are primarily related to dependency availability, incomplete geographic context, uncertainty in travel estimates, simulated rather than comprehensive real-world GPS testing, limited persistence scope and production hardening. These are explicitly documented so the prototype can be evaluated accurately without mistaking a successful demonstration for full commercial navigation readiness.

The next engineering priority is to strengthen reliability, privacy and practical validation before expanding into more advanced prediction and multimodal capabilities.

## Related documentation

- [System architecture](architecture.md)
- [AI design](ai-design.md)
- [Advanced capabilities](advanced-capabilities.md)
- [Evaluation results](evaluation-results.md)
- [Security and privacy](security-privacy.md)
- [API reference](api-reference.md)
- [Mapping provider decision](mapping-provider-decision.md)
- [Provider validation](provider-validation.md)
