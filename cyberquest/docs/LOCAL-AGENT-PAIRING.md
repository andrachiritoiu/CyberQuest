# Local Agent Management, Download and Pairing

This is a single-computer hackathon connection, NOT account authentication.
There are no Login/Register pages, user accounts or protected routes.
Do not deploy this flow publicly or forward its ports onto a LAN/internet.
Any process trusted to act locally has substantial authority; a local attacker
running as the same OS user is outside this demo's protection boundary.

## Start and test the complete flow on Windows

Requirements: JDK 21+ on PATH, Node/npm for React. Nmap is a separate optional
installation for scanning; pairing itself does not execute Nmap.
The ZIP includes the Java application and its Java dependencies, NOT a Java
runtime or Nmap. Install Nmap separately from its official distribution when
you want to scan.

From the cyberquest folder, build the whole reactor (engine -> agent -> app):

```powershell
.\mvnw.cmd -B -ntp verify
```

This creates:
- agent/target/cyberquest-agent.jar: executable Spring Boot agent JAR.
- agent/target/cyberquest-agent.zip: actual downloadable distribution.
- app/target/cyberquest.jar: backend application.

Start backend in one PowerShell window, still from cyberquest:

```powershell
java -jar app/target/cyberquest.jar "--cyberquest.security.extra-origins=http://localhost:5173,http://127.0.0.1:5173"
```

This uses the existing local database. The server is forcibly bound to 127.0.0.1.
The extra origins allow the existing Vite development proxy; the pairing-specific
guard additionally requires Origin to equal the incoming Host origin.
For another backend working directory, configure the actual ZIP explicitly:
--cyberquest.pairing.download=C:/absolute/path/cyberquest-agent.zip

Start React in a second window:

```powershell
cd cyberquest/frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --strictPort
```

If already inside cyberquest, use cd frontend instead.
Open http://127.0.0.1:5173 and choose Management -> Connect Agent.
The page is available in both modes at /management/agent and is not gated by login.
Pairing always uses real APIs, even if other frontend views use demo scan data.

1. Click Download Agent. A real ZIP downloads from /api/local-agent/download.
   If missing, the backend returns 503; it does not return a fabricated installer.
2. Extract the downloaded file, for example:

```powershell
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\cyberquest-agent.zip" -DestinationPath "$env:LOCALAPPDATA\CyberQuest\agent"
& "$env:LOCALAPPDATA\CyberQuest\agent\start-agent.cmd" pair
```

3. Click Generate Code in the browser. It displays a random XXX-XXX code and a
   countdown based on the backend expiration time (five minutes).
4. Enter that current code into the CLI when prompted. Do not put codes in command
   arguments, shared terminals, screenshots or logs.
5. In the browser, check the pending agent name and click Confirm this agent.
   Names are self-reported labels, not proof of hardware identity.
6. The CLI saves a private credential, acknowledges receipt, and sends heartbeats.
   The page shows Agent connected successfully and the actual agent ID/name.
7. Keep the CLI window open. Ctrl+C stops heartbeats; after 15 seconds plus the
   next browser poll, the page shows Agent disconnected.
8. Resume after restarting, without entering another code:

```powershell
& "$env:LOCALAPPDATA\CyberQuest\agent\start-agent.cmd" resume
```

Disconnect Agent revokes the credential and clears the pending claim/code.
A still-running old CLI cannot reconnect after revocation. To replace the agent,
disconnect first, generate a fresh code and repeat confirmation.
A new code invalidates any prior waiting code or pending claim.

Linux: extract the same ZIP, then run sh start-agent.sh pair or resume.
Java 21+ is required there too.

## CLI and existing scanning API

Direct equivalents:

```text
java -jar cyberquest-agent.jar pair
java -jar cyberquest-agent.jar pair --backend=http://127.0.0.1:8080 --name=Demo-Laptop
java -jar cyberquest-agent.jar resume
```

CYBERQUEST_BACKEND_URL sets the pairing command's default backend. Only HTTP
origins with literal localhost/127.0.0.1 are accepted; redirects are not followed.
The saved credential includes the backend URL, so resume reuses the same origin.

By default the private file is ~/.cyberquest/paired-agent.json (the user's
home directory on Windows too). CYBERQUEST_AGENT_CREDENTIAL_FILE can override it.
Writes are atomic and the file is restricted to its owner using Windows ACLs or
POSIX 0600 permissions. The file contains a secret: do not share or commit it.

No arguments still starts the existing agent scanning API on 127.0.0.1:8765.
It STILL requires its separate CYBERQUEST_AGENT_TOKEN (see agent/README.md).
When a saved pairing credential exists, that running API also sends heartbeats.
Neither pair nor resume starts Nmap or changes scan logic.
The new pairing credential does not authorize requests to the local scanning API
and is never substituted for X-Agent-Token. Pairing does not connect the existing
backend scan API to a remote scanning worker or change its existing behavior.

## Backend contract

All paths are under /api/local-agent. JSON follows the app's snake_case convention.
Every POST requires the existing X-CyberQuest-Confirm: 1 header. Browser requests
also need an accepted same-origin/proxied Origin. Agent CLI sends no Origin.

| Method/path | Purpose |
| --- | --- |
| GET /download | Real ZIP attachment; 503 if absent/incomplete |
| POST /pairing | New code + expires_at; max five generations per minute |
| POST /pairing/claim | code, agent_name, ticket -> claim_id + expires_at |
| POST /pairing/confirm | claim_id; explicit browser confirmation, returns no credential |
| POST /pairing/poll | claim_id plus X-Agent-Claim ticket; claimant-only delivery after confirmation |
| POST /heartbeat | X-Agent-Credential; proves current agent presence |
| GET /status | status, agent_id, agent_name, claim_id, expires_at; no secrets |
| POST /disconnect | Revoke and cancel, HTTP 204 |

Status values: NOT_CONNECTED, WAITING, CLAIMED, CONFIRMED, CONNECTED,
DISCONNECTED, EXPIRED. CONFIRMED means browser-approved but the agent has not yet
acknowledged credential receipt. CONNECTED requires an actual heartbeat.
The UI polls every 2.5 seconds. Missing heartbeats for 15 seconds imply
DISCONNECTED, not credential revocation.

Claim and generation attempts are rate-limited to five per minute globally for
this computer; polls to 120 per minute. Counters persist in SQLite.
Invalid/expired/consumed requests return 400 INVALID_PAIRING; rate limits 429.
A paired agent must be disconnected before generating a replacement code (409).
Revoked/invalid heartbeats return 401. A stale confirmation uses the claim ID and
cannot confirm a newer claimant. Transitions use conditional SQL updates, and
service operations are serialized to avoid multiple claim winners.

## Database and secret protection

New independent tables: local_agent_pairing (one local agent slot) and
local_agent_rate. Existing scan/content/score tables are not changed; no user
tables are introduced.
Code and ticket verifiers use HMAC-SHA256 with an OS-private random key file.
No plaintext pairing code is stored. Codes are consumed on claim and expire
after five minutes, including the pending confirmation/delivery period.

Confirmation generates a fresh 256-bit random credential. SQLite holds its HMAC
verifier and a temporary AES-GCM encrypted delivery copy. Only the claimant with
the random ticket can fetch that copy. Delivery retries remain possible until
the first credential-authenticated heartbeat; then the encrypted copy and
ticket verifier are erased. The browser's confirmation/status responses never
contain the credential.

Backend key: data/pairing.key relative to backend working directory, configurable
through cyberquest.pairing.key-file. It is owner-restricted on Windows/POSIX.
Preserve it with the SQLite database across restarts; losing it invalidates
existing secret verifiers/delivery data. The OS-private file boundary does not
protect against an attacker already controlling the same user account.

Secret-bearing DTO toString methods are redacted. Do not enable HTTP wire
logging, SQL bind-parameter tracing, request-body capture, or recording of
the pairing page: those external tools can capture secrets in transit.

## Automated verification

```powershell
# From cyberquest:
.\mvnw.cmd -B -ntp verify
# From cyberquest/frontend (after the Maven build):
npm.cmd ci
npm.cmd run build
npm.cmd run test:pairing
```

The browser tests start isolated services on 127.0.0.1:18080 and :15173 with a
fresh SQLite test database under frontend/target. They do not use your normal
scan database. Windows tests use installed Edge. On Linux install Playwright's
Chromium once with npx playwright install chromium. JAVA_HOME/PATH must identify
the Java installation used to run the backend and CLI.
CYBERQUEST_TEST_BROWSER can select another installed Playwright browser channel.

Tests exercise real ZIP contents, code hashing/expiry/reuse/limits, competing
claims, explicit confirmation, claimant-only delivery, heartbeat/disconnect,
revocation, and a packaged CLI pairing against a real HTTP backend. The CLI
restart test proves saved-credential reuse. Browser tests exercise the real
sidebar/page, download, pairing, confirmation, connected/disconnected states.
A second browser test uses explicit error fixtures for expired/unavailable states.

A pre-existing security test used the old one-argument hotspot API. Only that
test was adapted to the current explicit team-name contract; detection and
Nmap scanning logic were not changed.

Executed verification: full Maven reactor succeeded with 76 engine tests,
12 agent tests, and 146 app tests (including 10 local pairing tests), all with
zero reported failures/errors. The frontend production build/typecheck passed.
Two Playwright tests passed in headless installed Edge, including the real
backend + browser + packaged CLI flow. Browser UI expiry/download-error states
use explicit test-only fixtures; the successful flow is not mocked.
The build reports a Vite chunk-size warning, not a failure.

Verification used the available JDK 25 with Java release 21 compilation and a
temporary checksum-verified Node 24 runtime. Actual execution on JDK 21/Linux
was not performed in this Windows workspace. No real Nmap scan is required
or triggered by these pairing tests.

## Browser-requested LAN scan (agent control channel)

The paired agent also executes scans requested from the UI. On
Management -> Connect Agent, once the status is Connected, the page shows the
network the agent detected (interface, local IP, subnet, gateway, SSID). Enter
the target (prefilled with the detected subnet), tick the authorization box and
press "Scan this network". The backend queues exactly one job; the agent picks
it up on its next heartbeat, runs ScopeGuard and Nmap locally, uploads the two
XML reports, and reports the resulting scan id. The page links to
`/scan/{id}`, where the standard dashboard shows devices, findings and score.

| Method/path | Caller | Purpose |
| --- | --- | --- |
| POST `/api/local-agent/scan` | browser | Queue `{target?, confirm:true}`; target defaults to the agent's detected subnet |
| POST `/api/local-agent/heartbeat` | agent | Send `{network?, result?}`; the response carries the RUNNING scan job |
| POST `/api/local-agent/scans/import` | agent | Multipart `tcp` + `udp` XML with `X-Agent-Credential`; the backend merges and imports |
| GET `/api/local-agent/status` | browser | Pairing state + detected network + scan state |

Guardrails: the agent calls the same engine ScopeGuard used by the backend.
Public/reserved targets, targets outside the active subnet/allowlist, a
non-exact `RSH-<team>` SSID, and missing confirmation are rejected before Nmap
starts. The normalized target is the only target passed to Nmap, as one argv
element. Scans are sequential, rate-limited (10 per agent session) and
time-bounded. No scan starts on agent launch.

Linux-only: network detection uses `iproute2` (`ip -j`) and optional
NetworkManager (`nmcli`). The Windows build supports pairing but not agent-side
network detection in this version; use the backend live scan on the same host.

Manual verification on Ubuntu:

```bash
# 1. Backend + UI
cd cyberquest
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar --spring.profiles.active=dev
cd frontend && npm run dev     # http://127.0.0.1:5174

# 2. Agent (extracted ZIP)
cd /path/to/cyberquest-agent
java -jar cyberquest-agent.jar pair       # later: java -jar cyberquest-agent.jar resume

# 3. UI: Management -> Connect Agent -> Download Agent -> pair -> Confirm
#    Then review the detected network, tick authorization, Scan this network.
```

A real Nmap scan is performed only after the user confirms it on the authorized
team hotspot. Automated tests use mocks and fixtures and do not send packets.
