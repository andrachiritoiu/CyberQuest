# E8: Enterprise report content

content/report.json provides bilingual content for six report sections.
GET /api/reports/{id} is still a 501 placeholder; no PDF renderer or existing
report template is available to integrate. This task adds content, schema and
validation only. It does not generate a PDF or change application behavior.

## Schema and section order

The root contains schema_version ("1.0"), placeholders (the source manifest),
and sections (an ordered array). Each section has a stable id and ro/en objects
with title, introduction, template and empty_state. Sections 3-5 also have
no_findings text. Section 5 includes general_recommendations. Section 6 has a
mandatory bilingual disclaimer with display=mandatory_visible.

| Order | Stable ID | English title |
| --- | --- | --- |
| 1 | executive_summary | Executive Summary |
| 2 | scan_scope_methodology | Scan Scope & Methodology |
| 3 | detected_security_findings | Detected Security Findings |
| 4 | risk_analysis | Risk Analysis |
| 5 | recommended_remediation_actions | Recommended Remediation Actions |
| 6 | limitations_compliance_disclaimer | Limitations & Compliance Disclaimer |

Use one selected language throughout; do not mix languages or silently substitute
English for missing Romanian. Do not reorder or omit the six sections.
The disclaimer is the exact supplied text in both languages, including its two
paragraphs. Render the selected version visibly in section 6 with a distinct
heading/border and readable text, never only in metadata, a tooltip or tiny footer.
It must remain present even for empty, incomplete or failed scans.

## Dynamic placeholder contract

Tokens use {{snake_case_name}}. Each declaration has type (text, integer or rows),
sources (actual model/content paths), translated description and on_missing.
The last field is always section_empty_state: missing information is never
filled with invented values, zero, an assumed score or another scan's data.
All user-visible values must have explicit provenance in the selected scan or
be clearly identified as educational material.

| Placeholder | Type | Source and meaning |
| --- | --- | --- |
| scan_id | integer | ScanRecord.scanId; exact selected ID |
| scan_status | text | ScanRecord.status; persisted lifecycle state |
| scan_created_at | text | ScanRecord.createdAt; record creation, not scan start/end/duration |
| device_count | integer | Size of completed ScanRecord.devices; not total network inventory |
| finding_count | integer | Size of completed ScanRecord.findings |
| network_score | integer | Existing ScanRecord.networkScore, unchanged |
| scope_details | rows | Recorded source, file and network fields; no inferred coverage |
| observed_ports | rows | Device IP and port/protocol/state/service/product/version observations |
| finding_rows | rows | Stored findings, supporting evidence references and existing Enterprise notes |
| risk_summary | rows | Groups of existing severity/points plus engine-provided priority |
| remediation_rows | rows | Existing steps/references and Enterprise context for recorded codes only |
| evidence_gaps | rows | Specific missing fields and rule limitations supported by retained data |

A rows placeholder is an instruction to render structured rows, not a JSON blob
inserted into text. C must define the report DTO and localized table labels.
Retain separate data categories:
- Observed facts: DeviceView/PortView fields from this scan.
- Engine findings: FindingView code, IP, port, protocol, severity, points,
  evidenceId, evidenceLine and evidence. Preserve null port/protocol on
  device-level findings; never replace them with a standard port.
- Educational context: explanations[code].enterprise[language].technicalNote,
  evidence and limitations, labeled as rule descriptions/general context.
  The Enterprise evidence field describes a predicate; it is NOT the particular
  scan's evidence. Actual evidence remains FindingView.evidence and its references.
- Unknowns: absent metadata, unsupported conclusions and the appropriate
  localized empty_state.

Do not infer device type, hardware, internet exposure, software versions, CVEs,
scope coverage or a closed port from missing data or a port number.
Report filtered and ambiguous states as recorded; only an explicit closed state
supports describing that endpoint as closed.
Duplicate/conflicting observations must be flagged as uncertain rather than
silently combined into a stronger finding.

## Findings, risk and recommendations

Join enrichment by an actual stored finding code, never by port number alone.
Use only codes implemented by OfficialDetectionRules and present in this scan.
If notes are missing, retain the actual finding and show a missing-context
message; do not invent or substitute another finding's explanation.
Do not rerun detection during rendering or change stored findings.

Use existing severity labels and points without reclassification. Grouping and
counting are presentation operations, not a new risk model. Display a stored
network score of zero as zero, not as missing. A null score remains unavailable,
and a high score is not proof of security or NIS2 compliance.
The existing NetworkScorer computes the official result; the report must not
recompute, override or blend it with quizzes, phishing results or educational XP.
Resolve firstFixCode and mostDangerous against the same scan's findings; if a
priority reference is absent/inconsistent, show uncertainty instead of inventing
a replacement. Do not translate priority into incident probability.

remediation_rows reuses explanations[code][language].steps and references, plus
Enterprise technicalNote and limitations, only for actual recorded codes.
These existing steps were written for Family mode and may address a child/adult:
they are source educational guidance, NOT administrator-approved work orders.
Display them as educational source material pending administrator adaptation,
or have an administrator review/adapt them before issuing an actionable plan.
The professional general_recommendations in section 5 can be displayed unchanged;
they do not assert that each control is currently absent.
Do not automatically execute actions or mark findings resolved from task completion.

Resolved drift: MQTT_EXPOSED Enterprise evidence text mentions only the mqtt
service label, and the Java rule now matches only `mqtt`, as the brief requires
(the former `mosquitto` alias was removed). No explanation content was changed by E8.
Until the source note is reviewed, do not reproduce its predicate text as an
authoritative rule specification. The observed service and actual stored finding
remain the evidence; the risk note and limitations can still provide context.
The validator checks source existence, not full equivalence of prose and code.

## Empty and unavailable data

Use no_findings only when a completed, successfully stored result explicitly
contains an empty findings list. It does not mean "all secure" or "no
vulnerabilities." Do not show every one of the 15 codes as an absent finding.

For running/failed scans or unavailable result data, do not generate normal
counts/score/risk summaries from model defaults. Keep all six sections, display
their empty_state, retain known identity/status if desired, and always show the
disclaimer. Alternatively C may reject final PDF generation until completion,
while preserving these templates for a clearly labeled incomplete preview.

For a completed scan with some missing fields, preserve supported values and
replace only missing tokens/cells with that section's localized empty_state.
An available numeric zero must never be treated as false/missing.
Zero device/finding counts describe only the completed result, not the entire
network. A missing port is not a closed port. A missing timestamp/duration or
network label must not be inferred from file names or unrelated scans.

Do not copy a successful scan methodology into an imported scan's scope. Source
file names, network labels and XML format alone do not establish executed flags,
authorization, full port coverage or ownership.

## Backend PDF handoff for C

1. Load report.json as UTF-8 and select ro/en. Resolve an explicitly selected,
   authorized ScanRecord through existing backend authorization integration.
   This content task adds no authentication bypass or ownership assumptions.
2. Validate completion and provenance before filling dynamic data. Construct an
   evidence-only report DTO from the selected persisted result; do not use mock,
   latest-scan or cross-user fallback data.
3. Load the current reviewed explanations.json and join only recorded codes.
   Track engine/content versions externally when available; current ScanRecord
   does not record all collection parameters or engine version. Do not invent them.
4. Render titles, introductions, templates, empty/no-findings text and the mandatory
   disclaimer. Resolve token names through the declared manifest, not arbitrary
   object reflection or executable template expressions. Never leave raw tokens.
5. Format rows as localized tables/blocks. Preserve evidence IDs and line numbers
   when available; label educational content separately.
6. Escape all values as text; hostname, service, evidence and file metadata are
   untrusted. Do not evaluate markup, load URLs/external XML resources, or fetch
   references while rendering. Use embedded fonts that support Romanian diacritics.
7. Add renderer tests for zero vs null scores, missing metadata, empty findings,
   multiple devices, null device-level ports, scan isolation and a visible disclaimer.
   A content validator does not verify PDF layout or runtime authorization.

## Validation

Run from the repository root:

```powershell
python cyberquest/scripts/validate_report.py --self-test
```

Python 3 standard library only; paths resolve relative to the script.
--content can validate a candidate report file. The validator checks strict
UTF-8 JSON, duplicate keys, section IDs/order, all translations, exact mandatory
disclaimers, placeholder declarations/types/usage, empty states and source-field
existence in Java models. It also checks all 15 explanation sources and flags
selected unsupported affirmative claims, hardcoded scan values and static CVEs.

Phrase checks do not provide legal review or prove all semantic claims. The
actual content was reviewed against the current models/rules; renderer behavior,
privacy authorization and legal applicability remain outside this content check.

Executed: all validation checks and 22 rejection self-tests passed. Tests reject
missing/reordered/duplicate sections, absent translations/empty states,
missing/optional/altered disclaimers, invalid placeholders/sources/fallbacks,
affirmative compliance/vulnerability claims, hardcoded scores, static CVEs,
malformed/duplicate-key JSON and invalid UTF-8. Mutations occur only in memory.
