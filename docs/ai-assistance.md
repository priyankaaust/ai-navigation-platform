# NavPilot AI — AI Assistance and Developer Contribution

**Project:** NavPilot AI — Intelligent Journey Planning and Navigation Platform
**Purpose:** Transparent disclosure of AI-assisted development, developer contributions and verification.

## 1. Disclosure

I developed NavPilot AI using an AI-assisted software engineering workflow. I used ChatGPT to boost productivity by accelerating design discussions, implementation, code generation, debugging, test development and documentation. AI generated substantial code and offered technical recommendations, while I contributed directly to developing application logic, writing and modifying code, making implementation decisions, integrating components and verifying their behaviour.

My approach was to use AI as a development accelerator and learning resource, not as a substitute for my own software engineering judgment. I actively evaluated proposed solutions against the requirements and actual application behaviour, adapted the implementation where needed, and tested the results.

I established practical cost and scope constraints, translated user scenarios into application behaviour, contributed to code and business logic, integrated the implementation in my own environment, investigated failures by collecting diagnostic evidence, and verified corrections through repeated testing.

The development process was collaborative: when a feature did not work, I supplied the actual source code, error messages, HTTP responses, terminal logs or screenshots so that the next change addressed the observed problem rather than an assumed one. I used ChatGPT's analysis and code suggestions to iterate on the implementation, then tested the revised behaviour locally.

I distinguish the AI coding assistant used during development from Google Gemini, the runtime language-model provider integrated into the application. Both are part of this disclosure, but they serve different purposes.

## 2. AI tools and their roles

| Tool | Use | Role |
| --- | --- | --- |
| ChatGPT | Requirements analysis, technical design proposals, code generation and revisions, test design, troubleshooting, explanations, documentation and evidence organization | Development assistant |
| Google Gemini through the Google Gen AI SDK | Structured interpretation of natural-language journey requests | Runtime application component |

ChatGPT supplied substantial implementation guidance and generated code. I used that assistance to reduce repetitive work, explore solutions and accelerate development, while retaining an active role in writing, modifying and evaluating the implementation.

Gemini is invoked by the backend at runtime. It extracts typed travel intent. The model does not have unrestricted authority to execute database queries, invent geographic locations, or calculate final travel estimates. Deterministic backend logic validates the AI output and executes the permitted operations.

OpenStreetMap, Leaflet, Geoapify, OpenRouteService, PostgreSQL, GitHub Actions and the other libraries are application infrastructure or development tools rather than AI coding assistants. No additional AI coding assistant is claimed in this disclosure.

## 3. Division of contributions

The following describes the collaborative development workflow. It does not assign exclusive independent authorship to either party for every source file.

| Area | AI-assisted contribution | My contribution |
| --- | --- | --- |
| Requirements and scope | Interpreted requirements, proposed an incremental delivery plan and suggested which advanced capabilities to prioritize | Chose to work through the implementation incrementally, set a cost-conscious direction using open-source/open-data components and accessible API options, requested an affordable/free-tier AI option, and prioritized functional delivery and testing |
| Architecture | Proposed the layered React, Express, PostgreSQL, AI-adapter and provider-service architecture; generated diagrams | Reviewed the proposed structure, assembled the local application and checked that components connected successfully |
| Geographic integration | Suggested mapping-provider choices, adapter implementations, input validation, tests and troubleshooting | Prioritized a cost-conscious mapping approach, configured mapping credentials locally, ran live geocoding, nearby search and routing tests, and provided actual provider errors and results to guide corrections |
| Backend and REST API | Generated substantial service, controller, route, validation and middleware code suggestions | Contributed to backend logic and code changes, incorporated and adapted AI suggestions, integrated modules in the local repository, ran service and REST tests, and supplied current source files for documentation |
| AI integration | Proposed the Gemini adapter, prompts, structured schemas, tool registry, fallback strategy and deterministic orchestration; provided implementation code and tests | Installed and configured the SDK, contributed to implementation and adapter revisions, selected available models in response to provider availability, ran connectivity and structured-generation tests, and verified actual planning output |
| Constraint handling | Proposed deterministic hard/soft constraint calculations and mock-based test cases | Contributed to reasoning about application behaviour and business rules, ran feasible and conflicting journey scenarios, inspected results and reported failures |
| Frontend | Generated or revised React components, API calls, map rendering, manual planning, AI planning and feedback controls | Contributed to implementation and code changes, integrated the frontend in the local environment, ran browser scenarios and provided screenshots and observations |
| Database and history | Proposed the session-scoped persistence design, migration, transaction and idempotency logic, and test scripts | Verified existing PostgreSQL tables, applied the development steps, ran repository/API tests and exercised saved-trip behaviour in the browser |
| Live navigation | Proposed GPS-tracking logic, progress calculation, off-route detection, rerouting and development simulator | Executed simulated GPS updates, observed route deviation and recalculation, reported provider failures, and captured simulation evidence |
| Testing and CI | Generated deterministic and integration tests, evaluation runner, CI workflow and guidance on interpreting results | Ran the tests and production build locally, reported pass/fail results, committed code, resolved the GitHub workflow push permission issue and verified the successful CI run |
| Technical documentation | Drafted the architecture, AI design, API, security, privacy, evaluation and limitations documents, using information and source excerpts provided during development | Supplied implementation details, source code, commands, test outputs and screenshots; organized the documents for the repository and requested generalized project naming |

The development was a collaborative, iterative process. My contributions include original logic and code changes, requirements analysis, implementation decisions, integration, debugging and verification. AI assistance was substantial across the backend and frontend, and I do not claim exclusive independent authorship of every component. The division above describes the workflow rather than a measured percentage of code authorship.

## 4. Development decisions and problem-solving examples

### My approach to code and application logic

I translated business requirements into expected system behaviour, contributed to implementing the logic and modified code while working through the application. For example, I reasoned about the distinction between intentional repeat journeys and duplicate save operations, workshopped the behaviour for external provider failures, and worked directly on the Gemini adapter while incorporating the shared time-budget changes. When my adapter edits introduced a problem, I shared the affected code and used AI-assisted troubleshooting to correct the implementation.

My workflow was to understand the requirement, develop or refine the logic, use AI suggestions to accelerate implementation, test the resulting behaviour, and revise based on evidence. This allowed me to combine my software engineering background with AI-assisted productivity while remaining responsible for the application.

### 4.1 Cost-conscious technology and provider selection

One of my practical priorities was to make NavPilot AI affordable to develop and demonstrate. I chose to pursue open-source software, open geographic data and accessible API options instead of assuming a paid commercial mapping or AI platform was necessary.

With AI-assisted research and implementation guidance, the project combined Leaflet and OpenStreetMap-based map data, Geoapify for geocoding and nearby places, and OpenRouteService for routing. I also requested a free or affordable AI model and verified the Gemini models available to my account.

The distinction matters: Leaflet is open-source software, OpenStreetMap is open geographic data, and OpenRouteService is based on an open-source routing engine. The hosted mapping and AI endpoints remain third-party services with their own availability, quotas, licensing and pricing. Geoapify and Gemini are not described as open-source APIs merely because access may be available through a free tier.

I treated cost as an engineering constraint alongside feature coverage, provider reliability and the ability to demonstrate a working end-to-end journey. Actual monetary billing was not independently measured; I captured model token usage and latency through the application tests. Free development access does not imply unlimited or cost-free production access.

### 4.2 Affordable AI model selection and availability

I specifically requested a free or affordable model option for development. I configured Gemini locally, listed the models available to my account and completed live structured-generation tests.

When the initial configured model returned HTTP 503 due to high demand, I shared the actual provider error and tested another available model. With AI guidance, the adapter was extended to support bounded fallback. The resulting fallback behaviour was subsequently tested with a deliberately invalid model configuration and through a live REST journey.

This demonstrates an actual integration and reliability problem rather than a fabricated provider-success example. A free development configuration does not imply unlimited free production access.

### 4.3 Separating deterministic calculations from unreliable external APIs

A live constraint scenario initially failed when the AI provider was unavailable. The observed outcome was fallback_required rather than the expected constraint-conflict result.

The AI assistant explained why external dependencies should not determine the outcome of a deterministic business-logic test and proposed dependency injection and controlled test fixtures. I asked follow-up questions about this design and ran the revised tests.

The project now separates controlled regression tests from live provider-integration tests. This permits reproducible evaluation of constraints, tool authorization and fallback behaviour even when external APIs are unavailable.

### 4.4 Trip-history semantics and duplicate saves

While using the browser interface, I questioned whether the same route should be allowed to appear more than once within one session.

I identified a product distinction: two journeys with the same destination may intentionally have different stops, time constraints or purposes. A repeated submission of the same save operation is different from a new intentional journey.

The resulting design uses session-scoped idempotency to prevent unintended repeated mutations while allowing distinct trip records. The reported repository tests verified duplicate-save protection, authorized retrieval/deletion and unauthorized access rejection.

### 4.5 GPS simulation and live rerouting

Desktop GPS accuracy was insufficient in an observed browser test. With AI assistance, the development simulator made it possible to test controlled positions while stationary.

I executed on-route and off-route simulation commands, observed route deviation, verified a successful recalculation and then observed progress recovery. I also encountered a real DNS failure during a routing request and verified that the previous route was retained when recalculation failed.

The development screenshots explicitly identify GPS simulation. I do not claim that simulated movement was a real-world driving test.

### 4.6 Evidence-driven troubleshooting and iterative rework

When functionality failed, I did not simply request replacement code. I collected the available evidence, identified which part of the workflow was failing with the help of the assistant, and reran the relevant tests after changes or recovery of external services.

| Observed problem | Diagnostic evidence I supplied or collected | Resulting engineering action |
| --- | --- | --- |
| Gemini structured generation failed | HTTP 503 response describing high model demand; available model list; successful alternate-model test | Supported a configurable primary/fallback model strategy and verified fallback behaviour |
| Mapping-provider requests failed | HTTP 502 from the REST endpoint; HTTP 503 from Geoapify connectivity check | Distinguished a provider dependency failure from the planning logic and reran live tests when connectivity recovered |
| Route recalculation could not connect | Backend error cause EAI_AGAIN, curl host-resolution error, and Windows nslookup returning Query refused | Identified DNS/connectivity as the observed blocker; verified previous-route retention and later successful rerouting |
| A deterministic expectation failed during an AI outage | Assertion showing fallback_required instead of constraint_conflict | Discussed dependency injection and separated deterministic business rules from live provider behaviour |
| GPS readings were not accepted | Browser console showed readings of about 79–81 meters versus a 50-meter accuracy threshold | Tested intentional rejection of inaccurate readings and used labeled simulation to validate progress and rerouting |
| Workflow push rejected | Git output identifying the missing workflow scope | Corrected credential use and confirmed the remote push and CI success |

This process helped identify where rework was needed and where a problem required external service recovery rather than an unnecessary change to application code. I used observed outputs to guide the next iteration and to distinguish tested behaviour from assumptions. The assistant provided diagnostic interpretation and proposed changes; I executed the diagnostic commands, integrated the corrections and verified the observed results in my environment.

### 4.7 Continuous integration and Git workflow

I ran the deterministic regression suite and frontend production build locally. I pushed the implementation and CI workflow to the remote repository. An initial push failed because the personal access token did not have the necessary permission to update workflows; after correcting the credential use, the push succeeded.

I checked the GitHub Actions workflow result, which reported success for backend regression and the frontend production build.

## 5. Verification performed

I executed local and live tests and shared the resulting terminal output and screenshots during development.

| Verification | Observed evidence |
| --- | --- |
| Deterministic AI orchestration | 10/10 defined cases passed |
| AI security and validation | 10/10 defined cases passed |
| Advanced AI evaluation | 8/8 defined cases passed |
| Combined deterministic regression | 28/28 cases passed, with zero external API calls |
| Live integration suite | 7/7 suites passed in a recorded successful run after earlier provider/network failures |
| Navigation REST API | 11/11 reported cases passed |
| Trip repository | 10/10 reported cases passed |
| Error-handler tests | 7/7 reported cases passed |
| Browser workflows | Manual planning, AI journey planning, ambiguity, constraints and history scenarios demonstrated |
| GPS simulation | Route progress, deviation detection, recalculation and recovery demonstrated |
| Frontend build and CI | Successful local production build and successful CI jobs |

The test results describe the particular scenarios and runs documented in the repository. They do not prove comprehensive AI accuracy, production reliability, real-traffic performance or complete resistance to security attacks.

I retained earlier failed integration results rather than representing all executions as successful. Provider outages and DNS failures were part of the development observations.

## 6. Evidence and documentation integrity

The technical documents were substantially drafted with AI assistance based on supplied requirements, source excerpts, development discussions and reported test results. Some terminal-style PNG evidence was reconstructed by AI from actual pasted test output when an original screenshot was not available. These reconstructed images should be labeled as transcripts, not presented as original terminal captures. The generated JSON evaluation reports, executable tests and original screenshots remain the primary evidence of implementation and verification.

Service-generated response examples that could not be checked against the complete implementation are marked as illustrative or abbreviated in the API reference. No new live test has been implied by writing documentation.

The project includes a clearly identified GPS simulation mode and mock-based deterministic tests. Simulated and mocked results are not represented as real GPS measurements, live provider calls or production conditions.

Backend credentials and database passwords are configured privately rather than embedded in the published documentation. Observed Git ignore checks supported this separation; this is not a claim that every historical commit was independently audited for secrets.

## 7. Learning and ownership

This project combined hands-on software engineering with AI-assisted development and continuous learning. I used the assistant to accelerate implementation and explore technical concepts, including dependency injection, deterministic testing, AI model fallback, session isolation, idempotency and off-route navigation.

I contributed engineering judgment by prioritizing cost, questioning ambiguous product behaviour, preserving evidence of failed tests and distinguishing an environmental failure from an application defect. My responsibility is to review the final implementation, understand the behaviour of the components, verify the project in my local environment, and accurately explain my own contribution and the remaining limitations. I continue to deepen my understanding of the implementation and its engineering trade-offs so that I can explain and defend the decisions demonstrated in the project.

I am responsible for the final submitted repository and for ensuring that its claims and demonstrations are supported by the actual implementation. AI assistance does not replace that responsibility.

## 8. Short disclosure for the README

The following short summary can also be included in the repository README:

> NavPilot AI was developed using an AI-assisted software engineering workflow. I contributed directly to application logic, code development, integration, debugging and verification, using ChatGPT to boost productivity through design discussions, code and test generation, troubleshooting and documentation. I established a cost-conscious direction using open-source and accessible hosted services, configured and integrated the application locally, provided diagnostic evidence to guide rework, questioned trip-history behaviour, executed deterministic and live tests, exercised GPS-simulation scenarios, and verified the repository build and CI results. Google Gemini is the separate runtime model used for structured journey-intent extraction. The project distinguishes live provider results, mocked tests, simulated GPS data and reconstructed test transcripts. See the AI assistance declaration (`docs/ai-assistance.md`) for the full disclosure.

The relative link above is intended for placement in the root README.

## Related documentation

- [Development log](development-log.md)
- [System architecture](architecture.md)
- [AI design](ai-design.md)
- [Evaluation results](evaluation-results.md)
- [Known limitations](known-limitations.md)
