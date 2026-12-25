# NavPilot AI — AI Design and Orchestration

**Assessment scope:** Hariat Associate AI Engineer Advanced Assessment  
**Selected advanced features:** A — AI agent and tool orchestration; I — evaluation and regression testing.

## 1. Design objective

NavPilot AI turns natural-language travel requests into verified, constraint-aware navigation plans. The main design objective is to benefit from a language model's ability to interpret user intent without treating its generated text as authoritative geographic information or allowing it to perform unrestricted actions.

The language model is responsible for interpretation. Server-controlled services are responsible for validation, location resolution, route calculation, arithmetic, security and persistence.

The implementation is a bounded AI-assisted workflow, not an autonomous general-purpose agent.

## 2. AI architecture

```mermaid
flowchart TB
    U["Natural-language request and validated origin"] --> API["Express API and request validation"]
    API --> P["AI planner service"]
    P --> A["Gemini adapter"]
    A --> M["Primary or fallback Gemini model"]
    M --> J["Structured JSON response"]
    J --> Z["Zod schema validation"]
    Z -->|"Valid intent"| P
    Z -->|"Invalid response"| R["Controlled error or fallback"]
    P --> Q{"Clarification required?"}
    Q -->|"Yes"| CL["Ask user for clarification"]
    Q -->|"No"| T["Validated tool registry"]
    T --> G["Verified geocoding and nearby places"]
    T --> D["Stop-duration estimation"]
    T --> ORS["OpenRouteService routing"]
    G --> P
    D --> P
    ORS --> P
    P --> C["Deterministic constraint engine"]
    C --> FE["Journey, evaluation and tool trace"]
    FE --> S{"Explicit user save confirmation?"}
    S -->|"Yes"| DB[("Session-scoped trip storage")]
    S -->|"No"| N["Do not persist proposal"]

    classDef model fill:#f3e8ff,stroke:#9333ea,color:#581c87
    classDef verify fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef decision fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    class A,M,J model
    class API,Z,T,G,D,ORS,C verify
    class Q,S decision
    class FE,DB,N good
```

The AI adapter receives the natural-language request text. Geographic context, including the origin and resolved coordinates, is used by the deterministic planning services rather than being accepted as model-generated coordinates. Provider place descriptions are not a second set of model instructions in the normal planning sequence.

## 3. Model and provider selection

| Configuration | Implemented choice |
| --- | --- |
| AI provider | Google Gemini |
| SDK | `@google/genai` |
| Primary model | `gemini-3.5-flash-lite` |
| Fallback model | `gemini-3.1-flash-lite` |
| Model configuration | Environment variables |
| Prompt version | `1.0.0` |
| Temperature | `0` |
| Response MIME type | `application/json` |
| Response format | Structured JSON schema |
| Application validation | Zod |
| Shared AI generation budget | 10,000 ms |
| Maximum distinct model attempts | 2, when configured and eligible |

Gemini Flash-Lite was selected to support lightweight structured intent extraction and a responsive prototype. Model availability depends on the configured provider account and may change. Model names are configurable instead of being embedded throughout business logic.

During development, Gemini model availability varied. The initial structured-generation test using Gemini 3.1 Flash-Lite returned a temporary HTTP 503 during a period of high demand. Gemini 3.5 Flash-Lite subsequently produced a valid structured response. Both models are retained as configurable primary/fallback choices.

Temperature zero reduces sampling variability but does not guarantee identical responses, correct interpretation or deterministic end-to-end behaviour from a live language model.

### Environment configuration

```dotenv
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
```

Actual credentials are kept in the backend's private environment configuration. Reviewers must supply compatible credentials and models available to their account.

## 4. Prompt engineering

The system instruction is maintained separately in `backend/src/ai/prompts.js`. Prompt versioning makes changes traceable in evaluation results.

The prompt is designed to:

- Interpret the request as travel intent rather than a general conversation.
- Extract the destination and intermediate stops.
- Distinguish named-place stops from nearby category requests.
- Preserve required versus optional stops.
- Capture user-specified visit durations and leave unknown durations unspecified.
- Identify hard, soft or absent time constraints.
- Preserve explicit stop order.
- Request clarification for missing or unclear information.
- Return only the expected structured data rather than an invented route.

These are design objectives and a summary of the prompt's role, not a verbatim reproduction of the complete system instruction. The authoritative prompt is the version in `prompts.js`.

### Why a structured response?

A free-text answer such as “You can arrive in 20 minutes” is not sufficient for safe route calculation because it may be unsupported by mapping data.

A structured response is machine-readable and can be checked before any downstream operation. The SDK's response JSON schema guides output generation, while independent Zod validation catches malformed or unexpected fields after generation.

## 5. Structured trip intent

The schema is defined in `backend/src/ai/trip-plan.schema.js`.

The intent separates the destination, stop requests, time constraints, travel profile and clarification state.

| Field | Responsibility |
| --- | --- |
| `status` | Indicates readiness or the need for clarification |
| `destination` | Destination query |
| `stops` | Ordered requested intermediate locations or nearby categories |
| `constraints` | Time limits, deadline type and stop-order preference |
| `profile` | Supported travel profile |
| `clarificationQuestion` | Question to resolve missing or ambiguous intent, when needed |

Stop requests distinguish a named query from a nearby category and include visit duration and required status. Supported categories and profiles are constrained by the implementation. The schema rejects unexpected properties, including fabricated coordinate fields, rather than passing arbitrary model data directly to routing.

### Example — US-001

User request:

> Take me to Avalon Mall. Stop for gas for five minutes and grab coffee if possible. I must arrive within 30 minutes.

Example structured intent from a successful generation:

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

The five-minute fuel duration is explicitly supplied by the user. The coffee duration remains null until the application estimates it. The AI does not generate latitude, longitude, route geometry or a final ETA.

### Validation boundaries

The application validates:

1. The incoming REST request and geographic origin.
2. The AI response format and parsed JSON.
3. The structured trip-plan schema.
4. The selected tool name and arguments.
5. The provider's returned results.
6. The arithmetic and constraints used for journey evaluation.
7. The session and confirmation context required for saved journeys.

Schema validation reduces the permitted output space but does not prove that the model understood the user's intent correctly. User review and end-to-end evaluation are still needed.

## 6. Server-controlled tool orchestration

The AI planner service (`backend/src/services/ai-planner.service.js`) coordinates the execution order. The tool registry (`backend/src/ai/tool-registry.js`) exposes a bounded set of operations.

| Tool | Responsibility | Trust boundary |
| --- | --- | --- |
| `geocode_place` | Resolve a place using the mapping provider | Valid query and geographic context |
| `search_nearby_places` | Search for a supported nearby category | Validated category, coordinates and limits |
| `estimate_stop_duration` | Use a valid user duration or application estimate | Valid duration and supported stop type |
| `compute_route` | Calculate a route from verified points | Validated routing arguments |
| `save_trip` | Persist a confirmed trip | Validated arguments, session and explicit confirmation |

The normal AI planning flow uses server-controlled calls; the model does not select arbitrary URLs, generate executable JavaScript or issue SQL commands.

The guarded save tool is a capability of the registry, not an automatically invoked step in journey planning. A separate user-confirmed persistence operation saves a proposed journey.

### Example tool trace

For the gas-and-coffee example, a successful live response returned the following operation sequence:

```mermaid
flowchart TD
    A["geocode_place: Avalon Mall"] --> B["search_nearby_places: gas"]
    B --> C["estimate_stop_duration: 5 min"]
    C --> D["search_nearby_places: coffee"]
    D --> E["estimate_stop_duration: application estimate"]
    E --> F["compute_route: origin, gas, coffee, destination"]
    F --> G["Evaluate journey constraints"]
    G --> H["Return proposed journey"]
```

Each external mapping result is validated and normalized. When a necessary location is ambiguous, the service returns a clarification outcome instead of selecting an arbitrary match. The requested waypoint order is preserved in the routing request.

### Tool execution trace

The planner records tool name, outcome and elapsed time for executed operations. A representative successful response contains six operations for the example above. Tool trace timing helps identify slow services and supports evaluation. It does not expose raw API credentials.

On mapping errors, the provider error can propagate to the REST error handler. The prototype does not claim that a partial trace is returned for every failed request.

## 7. Deterministic constraint evaluation

The engine is implemented in `backend/src/ai/constraint-engine.js`.

The AI labels the deadline and extracts requested stop durations. The backend performs the calculations.

**Estimated total journey time = routing-provider travel duration + sum of visit durations.**

**Overrun = max(0, estimated total journey time − maximum allowed time).**

| Condition | Expected application outcome |
| --- | --- |
| No time constraint | Return the route and estimated journey duration |
| Total time at or below the limit | Constraint satisfied |
| Total exceeds a hard limit | Constraint conflict, explanation and user decision |
| Total exceeds a soft limit | Warning and explanation |
| Required stop unavailable or unresolved | Clarification or failure, rather than fabricating a stop |

In a recorded live response, the routing estimate was approximately 9.14 minutes, with 5 minutes for a required gas stop and 10 minutes estimated for optional coffee. The total was 24.14 minutes, satisfying the 30-minute hard constraint with roughly 5.86 minutes of estimated buffer.

An impossible time limit is reported explicitly. Suggestions can identify possible modifications but do not automatically remove required stops, silently alter the itinerary or promise an arrival time.

The supported constraint engine is not a general-purpose vehicle-routing optimizer, comprehensive absolute-date scheduling engine or live-traffic prediction model.

## 8. Ambiguity and hallucination mitigation

### Geographic ambiguity

Geoapify returned two entities named "The Rooms": a museum and a bus stop. Both had high confidence but different place IDs and categories.

This was a geographic entity ambiguity, not a Leaflet map rendering issue. The implementation preserves distinct entities and supports category-aware resolution and confirmation. A distance threshold alone would risk incorrectly merging genuinely different nearby entities.

A similar distinction was observed for Bannerman Park and the bus stop bearing the same name.

### Hallucination controls

- The model's responsibility ends at structured intent.
- Unexpected coordinate fields are rejected by validation.
- Verified mapping services resolve geographic entities.
- The routing provider supplies geometry and travel estimates.
- Missing, ambiguous or invalid provider results are not replaced by fabricated values.
- The user receives clarification, a controlled error or an appropriate fallback.

These controls reduce hallucination risks but do not establish zero hallucinations in all natural-language inputs.

## 9. Bounded retry, fallback and recovery

Model fallback is implemented by `backend/src/ai/gemini.adapter.js`.

The adapter permits distinct model attempts within a shared time budget. When a fallback model is available, the primary attempt is allocated up to roughly five seconds, subject to the remaining time; the fallback receives only the remaining shared budget. The underlying model request is given a timeout and an abort signal.

Retryable normalized failures include provider errors, unavailability and timeouts. A non-retryable invalid user request is not repeatedly submitted. Exhausted time or a response arriving outside the AI generation budget is rejected.

```mermaid
flowchart TD
    A["Start shared 10-second AI budget"] --> B["Attempt primary model"]
    B --> C{"Valid result before deadline?"}
    C -->|"Yes"| S["Return plan and metadata"]
    C -->|"No"| D{"Retryable failure?"}
    D -->|"No"| E["Return controlled error"]
    D -->|"Yes"| F{"Distinct fallback configured and time remains?"}
    F -->|"No"| E
    F -->|"Yes"| G["Attempt fallback using remaining budget"]
    G --> H{"Valid result before deadline?"}
    H -->|"Yes"| S
    H -->|"No"| E
    E --> I["Manual fallback for AI provider failures"]

    classDef dec fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef rec fill:#f3e8ff,stroke:#9333ea,color:#581c87
    class C,D,F,H dec
    class S good
    class E,G,I rec
```

### Recovery by failure type

| Failure | Recovery |
| --- | --- |
| Temporary Gemini overload or provider outage | Try configured distinct fallback model when eligible |
| Invalid structured model response | Reject invalid response; bounded recovery where eligible |
| Shared budget exhausted | Stop attempting additional models |
| AI unavailable after eligible attempts | Present conventional planning and preserve original request |
| Destination ambiguous | Ask for clarification instead of guessing |
| Geocoding or routing provider failure | Controlled mapping error; no fabricated route |
| Active-navigation rerouting fails | Retain previous route and notify user |

The 10-second AI generation budget is not a guarantee that the entire REST request, including mapping, completes within 10 seconds. SDK cancellation and scheduling may also add overhead. Late results are rejected rather than accepted as valid.

## 10. AI security and user control

The AI tool interface adopts a least-privilege, deny-by-default approach:

- Only tool names present in the approved registry may execute.
- Inherited object properties and unknown tool names are rejected.
- Tool arguments are schema-validated.
- Arbitrary SQL and arbitrary URL tools are not exposed.
- Server-side credentials are not made available as model tools.
- Unsupported categories and unexpected model-generated coordinates are rejected.
- Untrusted geographic descriptions are treated as data.
- Trip saving requires valid arguments and authorized session/confirmation context.
- Required stops are not silently discarded to satisfy an impossible time limit.

The deterministic test with malicious place-description text verifies that the normal orchestration sequence does not execute embedded instructions. This is evidence for the controlled tool boundary, not proof of exhaustive prompt-injection resistance against every possible live model input.

The user can review journey results before choosing to save them. Session-scoped ownership and parameterized persistence queries are described in [Security and Privacy](security-privacy.md).

## 11. AI observability and evaluation

### Captured metadata

The AI adapter returns metadata including:

- Provider and selected model.
- Prompt version.
- AI response latency.
- Input, output and total token usage when exposed by the provider.
- Fallback usage and attempted model outcomes, where applicable.
- Total measured model-attempt duration.

The planner also provides operation traces for successful tool execution. The recorded metadata supports incident investigation and repeatable comparison without storing raw access tokens.

### Recorded live observations

| Observation | Model | Latency | Input tokens | Output tokens | Total tokens |
| --- | --- | ---: | ---: | ---: | ---: |
| Initial structured generation, successful run | gemini-3.1-flash-lite | 1,296 ms | 67 | 42 | 109 |
| Alternate structured generation | gemini-3.5-flash-lite | 1,361 ms | 67 | 42 | 109 |
| Production adapter test | gemini-3.5-flash-lite | 1,637 ms | 513 | 172 | 685 |
| Successful live REST request, fallback model generation | gemini-3.1-flash-lite | 1,796 ms | 513 | 172 | 685 |

The recorded successful REST request had total latency of 5,341 ms, including mapping and orchestration. Its model attempts took approximately 2,373 ms in total, including a failed primary attempt and successful fallback. These observations represent different test calls and should not be aggregated into an unsupported average or model accuracy comparison.

The production prompt uses more tokens than the initial connectivity experiment because the request includes richer instructions and structured output requirements.

### Cost methodology

Actual monetary cost was not independently measured. Token usage is recorded, and estimated cost could be calculated using the active provider's applicable input and output rates:

**Estimated cost = input tokens × applicable input price per token + output tokens × applicable output price per token.**

If the provider quotes prices per million tokens, divide the corresponding token counts by one million before multiplying. Billing may include other charges or service-specific allowances. Failed attempts may also consume resources. No assumed zero-cost figure or unverified pricing is reported.

### Evaluation scope

| Metric | Evidence |
| --- | --- |
| Deterministic assertion success | 28/28 cases passed |
| Tool correctness | Controlled tests check the required tool sequence, waypoint order and rejection of unauthorized calls |
| Clarification quality | Defined ambiguity and missing-destination scenarios passed; no independent human-rating benchmark |
| Latency | Individual observed model and integration durations; no statistically meaningful percentile benchmark |
| Cost | Token counts recorded; monetary cost not measured |
| Failure and fallback | Controlled failure cases and observed live provider incidents |
| Regression | GitHub Actions reruns deterministic tests and validates frontend build |

The deterministic pass rate describes the defined assertions under mocks, not the accuracy rate of real user requests. The seven live integration suites passed in a successful run; earlier provider-dependent runs had failures during service or network interruptions.

For the detailed set of expected and actual test outcomes, see [Evaluation Results](evaluation-results.md).

## 12. AI implementation modules

| File | Design responsibility |
| --- | --- |
| `backend/src/ai/prompts.js` | System instruction and prompt version |
| `backend/src/ai/trip-plan.schema.js` | Structured response and application validation |
| `backend/src/ai/gemini.adapter.js` | Gemini SDK integration, timeout and fallback |
| `backend/src/ai/tool-registry.js` | Approved tools and argument validation |
| `backend/src/ai/constraint-engine.js` | Deterministic journey feasibility evaluation |
| `backend/src/services/ai-planner.service.js` | Orchestration and dependency injection |
| `backend/src/services/geoapify.service.js` | Geographic resolution and nearby searches |
| `backend/src/services/navigation.service.js` | Conventional navigation and ambiguity handling |
| `backend/src/services/routing.service.js` | Verified route computation |
| `backend/scripts/test-ai-planner.js` | Deterministic orchestration tests |
| `backend/scripts/test-ai-security.js` | Security and validation tests |
| `backend/scripts/test-ai-advanced.js` | Advanced reliability, ordering, and failure recovery tests |
| `backend/scripts/run-evaluation.js` | Evaluation reporting |

## 13. Main trade-offs and known weaknesses

- Structured generation improves consistency but cannot guarantee correct intent interpretation.
- Deterministic backend tools reduce geographic fabrication but depend on mapping-provider coverage and correctness.
- Nearby-stop selection is constrained by the implemented categories and is not comprehensive global route optimization.
- Estimated visit durations may differ from real activity durations.
- Relative time constraints are supported within the implemented schema; arbitrary scheduling requirements are not comprehensively handled.
- The shared AI budget balances responsiveness and recovery; external network behaviour may still cause delays.
- Fallback models can themselves be unavailable or have different capabilities.
- Controlled malicious-input cases do not substitute for a broad adversarial evaluation dataset.
- GPS and ETA updates do not include live traffic.
- No production-scale load testing or statistically representative AI benchmark is claimed.
- Actual billing cost has not been established.

## 14. Related documents

- [System Architecture](architecture.md)
- [Advanced Capabilities](advanced-capabilities.md)
- [Evaluation Results](evaluation-results.md)
- [API Reference](api-reference.md)
- [Security and Privacy](security-privacy.md)
- [Known Limitations](known-limitations.md)
- [AI Assistance Disclosure](ai-assistance.md)

The implementation source is authoritative for exact prompt wording, schema constraints and timeout/error-handling details.
