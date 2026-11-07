# B8 educational mission infrastructure

These are approved project policies, not additional official detection or scoring
requirements. There is no production educational content, AI generation, HTTP API,
JSON loader, persistence, automatic XP award, or before/after matching here.
All templates used by tests are explicitly synthetic and live in test sources.

## In-process contract

The types under `com.cyberquest.engine.mission` are proposed engine-side contracts
for Persons C, D, and E to integrate. Existing scan records and CSV schemas are
unchanged; no mission field is added to ScanResult.

```java
var catalog = new MissionCatalog(reviewedTemplates);
var generation = new MissionEngine(catalog).generate(analyzedScan, "ro");
// Send generation.missions() and availability diagnostics to the presentation layer.
// Keep catalog, MissionTemplate, and Translation on the trusted server side.
var evaluation = new MissionEvaluator(catalog).evaluate(trustedStoredMission, optionId);
```

MissionTemplate supplies an official finding code, explicit content version,
difficulty, nonnegative XP, an approval assertion, and reviewed translations.
Each translation contains a lesson, correct option ID, and correct/incorrect
feedback. A lesson contains title, explanation, 1–5 steps, a question and exactly
three options. Option IDs are unique and identical across supplied RO/EN translations;
the correct ID must also agree across languages. Language keys are exactly `ro` and
`en`. Approval, sentence limits, age-appropriate wording and translation quality
require human review; the engine does not certify those properties.

The catalog selects exactly one approved version per finding code. Duplicate
selections, missing required content, invalid options, or unapproved templates fail
validation. Partial languages are accepted so generation can report a specific
MISSING_TRANSLATION rather than substitute text. An empty catalog is valid.

Mission contains scanId, source filename, device IP, the complete actual Finding,
template version, room, difficulty, XP, language and a public Lesson. The lesson
contains no correct-answer field, server-side Translation, or feedback key.
Never serialize MissionTemplate or its Translation to a frontend.

## Generation and ordering

- Accept trusted, already analyzed scans only. No port or template alone creates
  a finding or a mission. The backend must supply a stable scan ID; missing identity
  returns MISSING_SCAN_ID. This engine does not prove an arbitrary caller's Finding
  came from detection; Person C must use persisted trusted analysis results.
- One mission per distinct `(scanId, device IP, finding code, port, protocol)` with
  an available approved template and requested translation. The actual code,
  evidenceId and evidence are preserved. Null ports/protocols remain null.
- Exact duplicate hosts/findings collapse for mission generation only. Conflicting
  finding payloads or nonidentical devices sharing an IP fail explicitly pending
  Person C's device identity contract. Findings and network scoring are unchanged.
- Stable mission IDs are SHA-256 of length-prefixed scan identity, device IP,
  finding code, port, protocol and template version. Language is excluded so
  language switching does not create a different mission identity. IDs are not
  authentication or anti-replay tokens.
- Recompute B6's first fix from actual findings, avoiding stale summaries. Put its
  mission first when available. Other missions follow severity, points, numeric IP,
  finding code, port and protocol. Missing first-fix content remains a diagnostic;
  other available missions keep their deterministic order.
- Numeric IP ordering reuses RiskPrioritizer.compareIps, now publicly accessible
  without changing its behavior: IPv4 before IPv6, numeric within a family,
  equivalent representations by text; invalid/missing fallback as in B6.
- Default configurable room mapping: router → Router Castle; computer → Laptop Lab;
  printer/camera/phone/unknown → Smart Home Island. Missing or unrecognized types
  use the configured unknown room. This is presentation, not verified identity.
- SSH_OPEN may produce an awareness mission only when content exists. It remains
  an informational zero-point finding. Empty/safe scans create no missions.

Generation returns separate immutable mission and diagnostic lists. Diagnostics
identify MISSING_TEMPLATE, MISSING_TRANSLATION, or MISSING_SCAN_ID using machine
codes; Person C/D supplies user-facing localization. No content is invented.

## Evaluation boundaries

MissionEvaluator validates the selected template version, language and option ID.
It returns only `learningCompleted` and the applicable reviewed feedback. It never
returns the correct option ID, changes scan findings, marks remediation complete,
awards XP, or changes the official score. Repeated evaluation is stateless and
repeatable. Configured XP is educational metadata on Mission, not an award receipt.

Person C must resolve the trusted mission from its ID on submission, rather than
accept a client-provided Mission. The catalog/answer key must not be accepted from
the frontend. Server-side evaluation prevents routine key exposure but does not
implement retry limits, progress storage, identity checks, or anti-farming policies.

## What Persons C and E must provide

Person E:

- Human-reviewed RO/EN templates and a versioning convention, per supported code.
- Explicit difficulty and XP; no values are derived from detection points.
- Titles, concise explanations, 1–5 steps, questions, three stable option IDs and
  texts, correct IDs, and feedback in both languages.
- Confirmation of content review and room policy. Sentence limits and translation
  correctness are human review responsibilities, not guessed by code.

Person C (coordinating frontend payloads with D):

- Trusted content loading/packaging schema and selected active versions. No JSON
  dependency or loader is added before the content file contract is agreed.
- Stable scan/device identities and handling ambiguous duplicate-IP devices.
- API routes and payloads, mission lookup by ID, server-side answer submission,
  and safe text rendering/localization of availability diagnostics.
- Persistent progress and profile identity, retry policy, XP-award deduplication
  across scans/devices/content versions, and eligibility for awards.
- Comparable before/after scan matching and remediation verification. Missing
  findings, disappeared devices, or successful quizzes alone are not proof of a fix.

Future integration must preserve detections, official score and CSV outputs. The
existing CLI is intentionally not changed to invent production mission content.

## Verification

The focused MissionEngineTest runner checks generation from findings, evidence
preservation, same-port findings, content diagnostics, order, first fix, both quiz
languages, immutable content, version validation, payload separation, SSH awareness,
configurable rooms, deterministic identity, conflicts, empty scans and synthetic
XML → detection → enrichment → mission → quiz integration. It runs without Spring
or external Java libraries.
