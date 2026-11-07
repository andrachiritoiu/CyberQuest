# E6: deterministic scan-grounded assistant

POST /api/ask replaces the existing 501 placeholder in the app module.
There is no LLM, network lookup, new scan, or parallel server.

## Authentication integration status: fail closed

The existing backend does not have authenticated-user identities or scan ownership
in its database schema. LocalhostGuardFilter is an origin/Host/confirmation
guard, not user authentication. E6 does not equate it with authorization.

RepositoryScanEvidenceSource requires a server-provided Principal and invokes
ScanAccessPolicy.requireRead before looking up the selected scan in SQLite.
No principal -> HTTP 401 AUTHENTICATION_REQUIRED.
The default ScanAccessPolicy denies use with HTTP 503
SCAN_AUTHORIZATION_NOT_CONFIGURED. It never grants access to local callers.

Teammate C must:
1. Supply trusted authentication middleware that establishes request Principal.
   A client-supplied user field/header must not be treated as authentication.
2. Implement a ScanAccessPolicy Spring bean backed by persistent owner/ACL data.
   Check each scan ID, including requests with unsupported questions. Return a
   standard ApiException for denied or unknown access. The default bean is replaced
   when an implementation is supplied; there is no allow-all configuration switch.
3. Apply the same identity/ownership policy to imports and the other scan APIs.
   Those existing endpoints are outside this task and currently lack user ACLs.
4. Keep successful responses as plain text in the UI; structured service/product/
   version values originate in untrusted XML and must never be rendered as HTML.

The authenticated HTTP flow was tested with a test-only ownership policy and real
SQLite persistence. A real production login/ownership integration remains pending.

## Request and response contract

The backend uses snake_case JSON. Camel-case scanId/deviceId request aliases are
accepted. language is required and must be ro or en. question is 1-500 characters.
device_id is optional and selects the exact device IP in this scan: the existing
public DeviceView has no separate device ID. Unknown devices yield insufficient
evidence rather than silently selecting another device.

```json
{
  "scan_id": 123,
  "question": "Is port 9100 open?",
  "language": "en"
}
```

Send X-CyberQuest-Confirm: 1 as required by the existing guard, plus the future
authentication credentials configured by C. Neither request example nor numeric ID
implies that scan 123 exists or that the current caller can access it.

A response with no relevant evidence is:

```json
{
  "answer": "I cannot determine this from the available scan. There is not enough evidence to answer this question.",
  "grounded": false,
  "evidence": [],
  "scan_id": 123
}
```

A supported answer includes observations such as "Device <observed IP>: TCP 9100
has reported state open." Each evidence object contains device_ip, port, protocol,
state, service, product, version, finding_code, evidence_id. Fields without
observations are null. They are copied from the selected stored scan, not inferred
from a port number. Finding references use the actual recorded evidence ID.

For an exact executed example, the synthetic ask-ports.xml test fixture records
192.0.2.20 / TCP 9100 / closed / jetdirect, without a finding for that closed
endpoint. With that device selected, the answer reports closed and grounded=true;
evidence includes the fixture's IP, port, protocol, state and service, with null
product/version/finding_code/evidence_id. This is test data, not a real scan claim.

## Supported question grammar and limits

Supported RO/EN patterns include:
- "Ce înseamnă portul 9100?", "Este portul 9100 deschis?"
- "Is port 9100 open?", "Is port 9100 dangerous?", "What does port 9100 mean?"
- "Is my printer exposed?", "Este imprimanta mea expusă?"
- A detection code alone, "What does PRINTER_RAW_EXPOSED mean?",
  or "Ce înseamnă TELNET_OPEN?"

Numeric port questions use TCP, including when the transport is omitted.
Explicit UDP requests, multiple questions, IPs embedded in prose, arbitrary
instructions and unsupported/ambiguous wording receive the localized fallback.
Use device_id to scope an IP instead of embedding it in the question.
Printer questions conservatively inspect TCP 9100 and require a supported,
recorded PRINTER_RAW_EXPOSED finding; they do not identify hardware from the
number alone. Printing services on other ports can be queried through the
finding-code pattern. This is intentionally a limited grammar, not a general
natural-language assistant.

Only completed scans are used. No latest-scan default or cross-scan search exists.
Every matched TCP endpoint is reported separately by device IP. Missing endpoints
are not labeled closed. Unknown states, duplicate IP entries, duplicate endpoint
rows, or over 100 evidence references produce insufficient evidence.
Known filtered/ambiguous Nmap states are reported verbatim without calling them
open or closed. An explicitly closed endpoint is reported only when state=closed.
Risk/safety questions without a supported recorded finding return insufficient
evidence even when the port is observed open. A risk explanation with a finding
still does not certify that using the service is safe.

A finding must exist in scans.result_json and match a finding obtained by the
unchanged OfficialDetectionRules engine from the same device/port metadata.
Newly recomputed findings are never added to the answer. Educational content is
retrieved from ExplanationService only for such matched findings and labeled as
educational context. No missing-content fallback is presented as a scan fact.

grounded=true means the response reports supported observations and optional
rule-based educational context. It does not certify safety, exploitation,
device type, current exposure, or a complete answer to a broad risk assessment.
Unknown-state or printer-type questions may return grounded=false with actual
observations in evidence, but their answer is still the exact localized fallback.

The observations describe the imported scan, not an independently verified live
network. No CVE mapping, hostname inference, version invention, exploitation
claim or arbitrary instruction following is implemented.

## Verification

From cyberquest:

```powershell
.\mvnw.cmd -B -ntp -pl app -am verify
```

The implementation run used the available JDK 25 with Java release 21 output.
The full affected backend/engine reactor build passed. AskApiTest uses
parser-compatible XML fixtures, the actual EngineAdapter, SQLite repository,
ExplanationService, MVC endpoint and a test-only ownership policy. It never
runs Nmap or creates fabricated production scans.

Executed result: 130 app tests (including 16 AskApiTest tests) and 57 engine
JUnit tests passed, with no reported JUnit failures or errors.
`git diff --check` also passed. No detection rules, agent files, missions,
explanations, or frontend files were changed for E6.
