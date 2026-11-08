# CyberQuest

CyberQuest is a cybersecurity learning and network-assessment application built for the
**R Systems Hackathon 2026** (24-hour build). It turns real Nmap scans of an authorized
local network into an understandable security score, a device inventory, prioritized
findings with remediation guidance, a visual network map and PDF reports — and pairs that
with family-friendly learning (Academy, XP), an accessible Senior mode, phishing-awareness
training and local e-mail analysis.

- **Backend:** Java 21 + Spring Boot 3, SQLite, plain-Java detection engine, OpenPDF reports.
- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS 4 + shadcn/Radix + React Router.
- **Languages:** Romanian and English everywhere. **Themes:** light and dark.
- **Privacy:** everything runs locally. The server binds only to `127.0.0.1`; no scan or
  e-mail content is sent to a third party unless you explicitly configure an AI provider key.

---

## Contents

1. [Feature overview](#feature-overview)
2. [Experience modes: Family vs Enterprise](#experience-modes-family-vs-enterprise)
3. [Authentication and accounts](#authentication-and-accounts)
4. [Dashboard](#dashboard)
5. [Scanning](#scanning)
6. [Scan history, comparison and trace](#scan-history-comparison-and-trace)
7. [Devices](#devices)
8. [Findings and guidance](#findings-and-guidance)
9. [Network Map](#network-map)
10. [PDF reports](#pdf-reports)
11. [Logs and Email Analysis (Enterprise)](#logs-and-email-analysis-enterprise)
12. [Phishing Awareness](#phishing-awareness)
13. [Kids Academy (Family)](#kids-academy-family)
14. [Senior mode (Family)](#senior-mode-family)
15. [Notifications](#notifications)
16. [Account settings and preferences](#account-settings-and-preferences)
17. [AI services](#ai-services)
18. [Local agent pairing](#local-agent-pairing)
19. [Security model and guardrails](#security-model-and-guardrails)
20. [API reference](#api-reference)
21. [Running locally](#running-locally)
22. [Command line](#command-line)
23. [Testing](#testing)
24. [Project layout](#project-layout)
25. [Documentation](#documentation)
26. [Known limitations](#known-limitations)

---

## Feature overview

| Area | What it does |
|---|---|
| Accounts | Local e-mail/password registration and login, hashed passwords, HttpOnly sessions, Family/Enterprise experience choice |
| Dashboard | Latest-scan security score, risk context, priority device, first recommended action, findings summary, scan trace, PDF download |
| Scanning | Nmap XML import (drag & drop) and live scans of the authorized network, with hard guardrails and confirmation |
| History | Every scan, score evolution, before/after comparison, trace, history deletion |
| Devices | Inventory for the selected scan with risk states and full per-device details |
| Findings | Severity/device/code/text filters, sorting, evidence, remediation steps and references |
| Network Map | Decorative world overview plus an interactive local topology with device drill-down |
| Reports | Downloadable PDF with six fixed sections and the mandatory NIS2 warning |
| Logs & Email | OpenSearch dashboard link and local `.eml` analysis returning clues, not a verdict |
| Awareness | Four-scenario phishing assessment with an independent Awareness Score |
| Academy | Mini-games, three learning zones, missions generated from real findings, XP, levels and achievements |
| Senior mode | Large-type guided experience: message checker, plain-language network status, step-by-step help |
| Notifications | Automatic scan events in the sidebar with an unread badge and configurable score threshold |
| AI | Scan-grounded assistant (Claude or built-in rules) and a Groq-backed tutor/practice-grading API |
| Agent | Downloadable local agent, pairing code flow and connection status |
| UX | Full RO/EN translations, light/dark themes, keyboard support, ARIA labels, reduced-motion support |

---

## Experience modes: Family vs Enterprise

The account type chosen at registration selects the default sidebar. It is a **UI experience
preference only** — it does not grant roles or extra API permissions. Existing accounts
default to `family`. The mode can be restored from the session on refresh.

**Enterprise** navigation:

| Page | Route |
|---|---|
| Dashboard | `/dashboard` |
| Scan | `/scan` |
| Devices | `/devices` |
| Network Map | `/network-map` |
| Findings | `/findings` |
| Email Findings / System Logs | `/logs-email` |
| History | `/history` |
| Notifications | `/notifications` |
| Connect Agent | `/management/agent` |

**Family** navigation:

| Page | Route |
|---|---|
| Dashboard | `/dashboard` |
| Scan | `/scan` |
| Devices | `/devices` |
| Network Map | `/network-map` |
| History | `/history` |
| Notifications | `/notifications` |
| Academy | `/academy` |
| Senior | `/senior` |
| Connect Agent | `/management/agent` |

Account settings are reached from the account menu at the bottom of the sidebar
(`/settings`). Family-only routes (Academy, Senior and the Phishing Awareness page when
opened from Academy) redirect other modes to the dashboard.

---

## Authentication and accounts

- **Register** (`/register`): username, e-mail, password and account type
  (**Family** or **Enterprise**, required, selected with accessible radio cards).
- **Login** (`/login`): e-mail and password. Passwords are hashed with
  **PBKDF2-HMAC-SHA256**; the session is a Spring `JSESSIONID` cookie marked
  **HttpOnly** and **SameSite=Strict**.
- **Session restore:** `GET /api/auth/session` returns the user and a CSRF token; the
  frontend restores the session and account mode on refresh.
- **Logout:** `POST /api/auth/logout`, from the bottom-left account menu. It invalidates
  the session and returns `204`.
- **CSRF:** authenticated mutating requests carry the CSRF token plus the
  `X-CyberQuest-Confirm: 1` header required by every `POST`/`PUT`/`DELETE`.
- **Account menu:** shows the account, links to Account Settings, exposes the theme
  shortcut and Logout.
- **Safety:** credentials are never placed in URLs, logs or `localStorage`; auth responses
  are `Cache-Control: no-store`.

The `account_type` column is added with an additive SQLite migration
(`ALTER TABLE auth_users ADD COLUMN account_type TEXT NOT NULL DEFAULT 'family'`), so
existing databases keep working and default to Family.

---

## Dashboard

The dashboard shows the **latest scan** and adapts to the selected experience.

**Enterprise dashboard**
- Security score card with a gradient score ring (score `null` is shown as unavailable,
  never as zero) and a risk indicator.
- Scan status, asset and finding badges, critical count and a shortcut to the findings
  workspace.
- Priority device card and first recommended action derived from the engine's
  `most_dangerous` / `first_fix_code`.
- Findings section, scan trace and a PDF report button.
- Handles `running`, `failed` and incomplete scans with explicit states and an `error` code.
- Refresh action reloads the latest scan.

**Family dashboard** — a simplified, friendly view of the same latest scan (score and
plain-language risk context) with links into Academy.

Empty, loading and error states are shared components; no data is invented when a scan is
missing.

---

## Scanning

### Import an Nmap XML file
- Drag & drop or choose an XML file in the drop zone on `/scan`.
- The **Import scan** button sits inside the drop zone, centered below **Choose file**.
- Client-side validation: file type, non-empty file, **10 MB** limit and basic XML checks.
- Server parsing validates that the document is a valid `nmaprun` XML (entities in a
  `DOCTYPE` are rejected) and stores devices, findings and the score in SQLite.
- Rejected files are not saved; the next import works normally.
- A successful import navigates to the scan details page with a success notice.

### Live scan
- The Scan page shows the detected network (interface, local IP, subnet, gateway, SSID)
  and whether it is the team hotspot.
- The user must explicitly authorize the scan and confirm it in a dialog before it starts.
- The backend enforces, in order: IPv4 literal only → not public/reserved → at most `/24` →
  inside the active subnet and allowlist → SSID exactly `RSH-<team-name>` → `confirm: true`.
- The request returns `202`; the UI polls `GET /api/scans/{scan_id}` until the status is no
  longer `running`.
- Only one live scan can run at a time (`409 SCAN_IN_PROGRESS`).
- Failures are asynchronous and readable from the scan (`status: "failed"` plus `error`):
  `NMAP_NOT_FOUND`, `NMAP_PERMISSION`, `NMAP_FAILED`, `PARSE_ERROR`, a guardrail code or
  `INTERRUPTED`.
- The local agent path (`Connect Agent`) can run the scan on the paired computer; see
  [Local agent pairing](#local-agent-pairing).

Both import and live scans produce the same `scan_id`, score, devices, findings, trace and
notifications. **`scan_id` is the only identifier used by the UI** — never `id`.

---

## Scan history, comparison and trace

**History (`/history`)**
- Lists all scans with status, source (`import` / `live`), score and timestamp.
- Score evolution chart across completed scans.
- Before/after comparison selector for completed scans.
- Delete the entire history with an explicit confirmation
  (`DELETE /api/history?confirm=true`); preferences survive deletion.

**Comparison (`GET /api/scans/{id}/compare/{other}`)**
- Score before/after, delta and trend (`up` / `down` / `same`).
- New and gone devices, plus devices with possible changes (same IP, different identifying
  fields — not assumed to be the same device).
- Ports opened/closed and findings resolved/new.
- Findings on devices that disappeared are reported as **unverified**, not “resolved”.

**Scan trace (`GET /api/scans/{id}/trace`)**
- Six stages: `start`, `xml_read`, `rules`, `score`, `history_compared`, `report`.
- Shows how the result was produced and the XML line/excerpt behind each finding.
- XML excerpts and evidence are untrusted text and are rendered as text only.
- Demo scans loaded by the `dev` profile have no trace.

---

## Devices

`/devices` shows the inventory for the selected scan (default: latest; selectable via
`?scan_id=`):
- Summary counts for safe, attention and high-risk devices.
- Searchable/filterable device cards or table depending on viewport.
- Risk badges per device, with unknown risk shown honestly.
- Clicking a device opens `/devices/{deviceId}?scan_id=...`:
  - name/hostname, IP, reported type, vendor;
  - open ports, protocols, services, product/version and HTTP titles;
  - per-device findings with severity and remediation;
  - evidence and evidence IDs;
  - the same PDF report and navigation back to the scan.

Hostnames, banners and titles are untrusted; they are escaped (no
`dangerouslySetInnerHTML`), so input such as `<b>evil</b>` stays literal text.

---

## Findings and guidance

`/findings` is the findings workspace:
- Select another scan without losing context (`?scan_id=`).
- Filters: severity, device, finding code and free-text search.
- Sorting by severity, code or points, ascending/descending.
- Results link to `/findings/{findingId}` with the full explanation.
- PDF report download for the current scan.

Each finding detail page shows:
- code, severity, points, affected IP/port/protocol and evidence;
- a reviewed explanation with numbered remediation steps and references, from
  `content/explanations.json` in the requested language;
- a generic fallback text when no reviewed explanation exists (never invented guidance).

`GET /api/findings/{code}/explanation?lang=ro|en` supplies the localized content.
The engine's 15 official rules and the score formula
(`max(0, 100 − Σ points)`) are authoritative; neither the UI nor any LLM changes them.

---

## Network Map

`/network-map` is the single topology experience (the old separate `/topology` page was
removed).

**World overview**
- A cinematic dark map with a locally embedded **Natural Earth 110m** land outline rendered
  as a dotted silhouette (no external map service or runtime dependency).
- Decorative amber/cyan nodes and dashed arcs, plus a subtle sweep and HUD framing.
- **Decorative content is labeled as decorative and not monitored traffic.** The UI does
  not invent device locations, attacks, traffic or global threat data.
- The local network appears in an **Unlocated networks** panel because private IPv4
  addresses carry no geographic coordinates; the panel shows the device count and scan ID.
- **Open local network** switches to the local topology.

**Local topology**
- Interactive devices and gateway detection, with an investigation rail and risk legend.
- Selecting a device opens a details panel with metadata, ports and findings.
- **View full device details** links to `/devices/{deviceId}?scan_id=...`.
- Keyboard selection, zoom/pan controls, a device selector for non-pointer use and
  responsive layouts.
- Layout positions are schematic; they are not verified physical links.
- **Back to world map** returns to the overview.

---

## PDF reports

`GET /api/reports/{id}?lang=ro|en` generates a PDF with OpenPDF entirely locally:

- six sections in a fixed order, in one language;
- the mandatory **NIS2 warning** always present in a visible box;
- only data from the selected scan — missing values appear as “could not be determined”
  or “—”, never invented; a score of `0` stays `0`;
- `running`/`failed` scans still produce a report with empty sections and the warning;
- untrusted scan text is written as text; DejaVuSans is embedded for diacritics;
- errors: `404 NOT_FOUND`, `400 INVALID_LANGUAGE`.

The UI exposes download buttons on the dashboard, findings workspace and device details.

---

## Logs and Email Analysis (Enterprise)

Route `/logs-email`, Enterprise only, with two tabs. **Email Analysis is the default tab.**

**Email Analysis**
- Upload a saved `.eml` file (maximum **1 MB**) to the local backend analyzer
  (`POST /api/eml/analyze`).
- The result is a **set of clues, not a verdict** — there is no “is phishing” field and no
  risk score.
- Shows masked headers, authentication results (SPF/DKIM/DMARC as reported in headers —
  nothing is verified over DNS), defanged links, attachment metadata and explicit
  limitations.
- An **indicator threshold** (`high` by default, plus `medium` and `low`) filters which
  clues are shown; the choice is stored in `localStorage`.
- Evidence, subjects and filenames are untrusted text and are rendered safely.
- The file is analyzed locally; the inbox is never touched and the e-mail is not stored.
  Each successful analysis writes only anonymized audit metadata (size, SHA-256, clue
  codes), which `DELETE /api/history` also clears.

**System Logs**
- Links to the **OpenSearch** Discover dashboard in a new tab.
- URL resolution: `VITE_OPENSEARCH_URL` at build time, otherwise
  `http://localhost:5601/app/discover`.
- The application does not read, upload or parse log files itself and does not claim
  unavailable log analysis.

---

## Phishing Awareness

Route `/phishing-awareness` (linked from the Academy card for Family, and reachable for
Enterprise). Four fictional scenarios, each with a message, a question and options:

1. **Introduction** explaining the exercise.
2. **Playing** one scenario at a time, with focus moved to each question.
3. **Feedback** after each answer, explaining why the choice is or is not safe.
4. **Results** with:
   - an **independent Awareness Score** (0–100%) and its band;
   - a per-scenario review;
   - **Practice again / Restart**.

The result is saved locally and restored on return. The Awareness Score is separate from
the network security score, awards **no XP**, and does not affect missions or notifications.

---

## Kids Academy (Family)

Route `/academy`, Family only.

- **Hero:** welcome panel, current level, total XP and progress to the next level, a
  **Continue learning** / **Choose mission** button, and a link back to the Family dashboard.
- **Mini-games** (`/academy/games/...`):
  - **Phishing Detective** — available, awards XP on completion;
  - **Password Hero** — available, awards XP on completion;
  - **Spot the Danger** — marked coming soon.
- **Learning zones** (`/academy/zones/...`): **Router Castle**, **Laptop Lab** and
  **Smart Home Island**, each mapping finding codes to topics.
- **Missions** (`/academy/mission`): generated from the current scan's real findings, so
  the lessons match what is actually on the home network.
  - 13 finding codes are mapped to zones; `SSH_OPEN`, `UNKNOWN_DEVICE` and `RESERVED_IP`
    intentionally fall back to a generic mission instead of being forced into a zone.
  - Completing documented missions awards **20 XP** each.
- **Progress:** XP, level, completed missions, achievements and recent activity are tracked
  by `MissionProgressContext`; the Academy shows the latest completed activity.
- Games and missions never alter the scan, its score or its findings.

---

## Senior mode (Family)

Routes under `/senior`, Family only. The Senior shell uses larger typography, generous
spacing and fewer choices.

- **Senior Home** (`/senior`): three large actions — check a message, see the network, learn.
- **Message checker** (`/senior/message`): paste a suspicious message; analysis happens
  **entirely in the browser** (`analyzeMessage`), with no upload and no network request.
  The page gives a plain-language explanation and next steps.
- **Network** (`/senior/network`): plain-language status (`safe` / `attention` / `critical`),
  number of devices and problems, and the first recommended action from the latest scan.
- **Guide** (`/senior/guide`): step-by-step remediation for the selected finding, with
  links back to the network view.
- **Learn** (`/senior/learn`): short educational content.

Senior mode never changes scan data or awards XP.

---

## Notifications

Notifications are generated automatically after scans and shown **in the sidebar only**
(the header bell was removed), with an unread badge.

Event types:

| Event | Category | When |
|---|---|---|
| `SCORE_BELOW_THRESHOLD` | `score` | scan score is below the current notification threshold |
| `HIGH_FINDING` | `risk` | a `high` finding is present |
| `NEW_DEVICE` | `inventory` | device not present in the previous comparable scan |
| `NEW_PORT` | `inventory` | port not open in the previous comparable scan |
| `FINDING_RESOLVED` | `progress` | finding present before and absent now |

- A previous scan is comparable only if it is the most recent successful scan from the same
  network with at least one common IP; unrelated files are not compared.
- The same scan never produces duplicate notifications.
- The **threshold** is 0–100 (default **70**) and is stored in preferences; changing it is
  reflected immediately.
- `GET /api/notifications?unread_only=true` lists unread items; marking read is
  `POST /api/notifications/{id}/read`.
- The Notifications page allows reading all messages; navigation re-fetches counts.

---

## Account settings and preferences

Route `/settings`, reachable from the bottom-left account menu.

- **Profile:** username, e-mail and account type. Profile fields are **read-only** because
  no backend profile-update endpoint exists; the page says so instead of faking an edit.
- **Preferences:**
  - **Theme:** light/dark.
  - **Language:** Romanian/English.
- **Account type note:** explains that the experience can only be chosen at registration.
- **Security note:** passwords are hashed and sessions are HttpOnly.
- Preferences are stored server-side (`GET`/`PUT /api/preferences`) and survive restarts
  and history deletion; the UI also keeps local preferences for instant display.

Language and theme apply across the workspace, including Senior pages and Academy.

---

## AI services

Two independent AI capabilities exist. Neither affects findings, severities, the score,
notifications or XP.

### Scan-grounded assistant (`POST /api/assistant/ask`, FR-12)

Answers questions about **one scan** (for example, “is it safe that my printer has port
9100 open?”).

- **With Claude:** set `ANTHROPIC_API_KEY` in the terminal that starts the backend — never
  in files, `VITE_*` variables, the browser or commit messages.
- **Without a key**, with `cyberquest.assistant.enabled=false`, offline, on a timeout or on
  any error, answers come from built-in RO/EN rules (most dangerous device, first step,
  finding-code meaning, open ports on an IP or port, score). If the scan does not contain
  the answer, the assistant says so.
- **Data sent:** only the selected scan's open ports, services, findings, score and the
  difference from the previous scan. No MAC addresses. Hostnames, banners and titles are
  treated as untrusted data (control characters removed, truncated, kept in a data block).
- **Bounded context:** up to 64 devices, 32 ports per device and 128 findings; truncation
  is stated explicitly, and absence of an entry is not proof that a port is closed.
- **Grounding check:** an LLM answer mentioning an IP, port or finding code not present in
  the scan, a CVE or a phone number is replaced by the rule-based answer.
- **Limits:** questions up to 500 characters, 20 requests/minute
  (`cyberquest.assistant.rate-limit-per-minute`), errors `400 INVALID_ASSISTANT_REQUEST`,
  `404 NOT_FOUND`, `409 SCAN_NOT_READY`, `429 ASSISTANT_RATE_LIMIT`.
- **Privacy:** conversations are not stored; audit records contain only scan ID, answer
  source and duration.

Relevant settings in `application.properties`:

| Setting | Default |
|---|---|
| `cyberquest.assistant.enabled` | `true` |
| `cyberquest.assistant.api-key-env` | `ANTHROPIC_API_KEY` |
| `cyberquest.assistant.model` | `claude-opus-5-5` |
| `cyberquest.assistant.effort` | `low` |
| `cyberquest.assistant.max-tokens` | `4096` |
| `cyberquest.assistant.timeout-seconds` | `25` |
| `cyberquest.assistant.server-fallback` | `true` |
| `cyberquest.assistant.rate-limit-per-minute` | `20` |

### AI tutor and practice grading (`/api/ai/...`, `/api/practice/...`)

A Groq-backed tutor with hint/general-chat endpoints and server-side practice grading.

- Configure `GROQ_API_KEY` (and optionally `GROQ_MODEL`, default
  `openai/gpt-oss-120b`) in the backend terminal.
- Endpoints:

  | Endpoint | Body | Result |
  |---|---|---|
  | `POST /api/ai/chat` | `{message, language, challenge?}` | `{reply, context_id, turn}` |
  | `POST /api/ai/clear` | `{language, challenge?}` | `204`, clears only that conversation |
  | `POST /api/practice/{kind}/{id}/attempt` | `{option_id}` | grading feedback after a valid attempt |

- `kind` is `phishing`, `password`, `awareness` or `mission`; `challenge` is omitted for
  global chat. The backend validates challenge IDs against its authoritative catalog and
  whitelists public fields; answer keys never reach Groq and are not sent to the browser
  bundle.
- Without a Groq key, chat returns `503 AI_NOT_CONFIGURED`; practice grading still works.
- Limits: 2,000-character messages, 12 requests/minute per session, 60/minute per instance,
  2 simultaneous provider calls, eight conversations and six exchanges per conversation.
- Markdown from the model disables raw HTML, images and clickable links.
- In this branch the tutor React components are present, but the chat drawer is not mounted
  in the workspace navigation; the HTTP APIs remain available. See
  [docs/AI_TUTOR.md](docs/AI_TUTOR.md) for the full contract.

---

## Local agent pairing

Route `/management/agent`.

1. **Download Agent** returns a ZIP containing `cyberquest-agent.jar` (Java 21+ and a
   separate Nmap installation are required for scanning).
2. **Generate Code** creates a short pairing code with an expiry countdown. Copy it.
3. In the extracted folder run `java -jar cyberquest-agent.jar pair` and enter the code
   when prompted.
4. The page moves to `CLAIMED`; review the agent name (supplied by the claimant) and click
   **Confirm this agent**.
5. The agent acknowledges and the page shows `CONNECTED` with the detected network
   interface, local IP, subnet, gateway and SSID.
6. **Disconnect Agent** ends the pairing.

States: `NOT_CONNECTED`, `WAITING`, `CLAIMED`, `CONFIRMED`, `CONNECTED`, `DISCONNECTED`,
`EXPIRED`. The page polls status every 2.5 seconds and shows honest errors when the backend
or agent is unavailable.

Pairing connects **this computer**, not a user account, and is intended for the local demo.
The backend must never be exposed publicly.

---

## Security model and guardrails

- **Localhost only:** the server binds `127.0.0.1:8080`; `Host` and `Origin` are validated.
  `dev` adds `http://localhost:5173/5174` and `http://127.0.0.1:5173/5174`.
- **Confirmation header:** every `POST`/`PUT`/`DELETE` on `/api/**` requires
  `X-CyberQuest-Confirm: 1`; missing it returns `403 CONFIRM_HEADER_REQUIRED`.
- **CSRF:** authentication mutations also require the CSRF token from
  `GET /api/auth/session`.
- **Sessions:** HttpOnly, SameSite=Strict `JSESSIONID`; auth responses are `no-store`.
- **Passwords:** PBKDF2-HMAC-SHA256 hashes, never stored in plain text.
- **Scan guardrails:** IPv4 literal only, public/reserved IPs refused, maximum `/24`,
  subnet and allowlist enforcement, exact `RSH-<team-name>` SSID, `confirm: true` for live
  scans, one live scan at a time.
- **File limits:** 10 MB for XML imports, 1 MB for `.eml`.
- **Untrusted text:** scan-, XML- and e-mail-derived strings are always rendered as text;
  `dangerouslySetInnerHTML` is never used.
- **Honest data:** private IPs have no geographic coordinates and are shown as unlocated;
  decorative map elements are labeled; unavailable analyses say so; `null` scores are not
  turned into zero.
- **Secrets:** API keys live only in environment variables, never in source, fixtures,
  prompts, URLs or commit messages. `.env` is gitignored.
- **Secret scanning:** run gitleaks before merges:

  ```bash
  gitleaks dir . --config .gitleaks.toml
  gitleaks git --config .gitleaks.toml
  ```

- **Deletion:** history deletion requires `?confirm=true`.

---

## API reference

All JSON fields are `snake_case`. Errors use
`{ "error_code": "...", "message_ro": "...", "message_en": "..." }`.
The full contract, status codes and examples are in [docs/api.md](docs/api.md).

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/auth/session` | current user + CSRF token |
| `POST` | `/api/auth/register` | create an account (with `account_type`) |
| `POST` | `/api/auth/login` / `/api/auth/logout` | sign in / sign out |
| `GET` | `/api/network/info` | detected interface, IP, subnet, gateway, SSID |
| `POST` | `/api/scans/import` | import Nmap XML |
| `POST` | `/api/scans/live` | start a guarded live scan |
| `GET` | `/api/scans` | scan summaries |
| `GET` | `/api/scans/{id}` | full scan details |
| `GET` | `/api/scans/{id}/compare/{other}` | before/after comparison |
| `GET` | `/api/scans/{id}/trace` | six-stage scan trace |
| `GET` | `/api/findings/{code}/explanation?lang=ro\|en` | localized guidance |
| `GET` | `/api/notifications[?unread_only=true]` | notifications |
| `POST` | `/api/notifications/{id}/read` | mark read |
| `GET` / `PUT` | `/api/preferences` | threshold, mode, language |
| `DELETE` | `/api/history?confirm=true` | delete all history |
| `GET` | `/api/reports/{id}?lang=ro\|en` | PDF report |
| `POST` | `/api/ask` | deterministic scan-grounded Q&A |
| `POST` | `/api/assistant/ask` | Claude/rule-based scan assistant |
| `POST` | `/api/eml/analyze` | local `.eml` clue analysis |
| `POST` | `/api/ai/chat`, `/api/ai/clear` | AI tutor |
| `POST` | `/api/practice/{kind}/{id}/attempt` | practice grading |
| `GET` | `/api/local-agent/status` | pairing status |
| `POST` | `/api/local-agent/pairing`, `.../confirm`, `/disconnect` | pairing flow |
| `GET` | `/api/local-agent/download` | agent ZIP |
| `POST` | `/api/local-agent/scan` | agent-initiated scan |

---

## Running locally

### Prerequisites

- **JDK 21** (`java -version` must report 21).
- **No global Maven install** — use the committed Maven Wrapper.
- **Node.js 20+ and npm** for the frontend.
- **Docker + Docker Compose** only for the local laboratory targets.
- **nmap** only for live scanning.
- **gitleaks** for the pre-merge secret scan.

### Build and test the backend

From `cyberquest/`:

```bash
./mvnw -q test                 # Linux / macOS
mvnw.cmd -q test               # Windows
```

This builds and tests both Maven modules:

- `engine/` — plain Java 21 + JUnit 5, no Spring;
- `app/` — Spring Boot API and persistence.

The wrapper downloads Maven 3.9.9 on first use.

### Run the backend

```bash
./mvnw -q -DskipTests install
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar
```

- The app refuses to start if `file.encoding` is not UTF-8.
- Add `--spring.profiles.active=dev` to load two demo scans into an **empty** history and
  allow the Vite origins.
- The server binds only to `http://127.0.0.1:8080`.

Frontend development against Vite:

```bash
cd frontend
npm ci            # or npm install
npm run dev       # http://127.0.0.1:5174, strict port, /api proxied to :8080
```

Production-style single process:

```bash
cd frontend
npm run build     # output copied/served by Spring in the packaged demo
```

On Windows, `.\scripts\windows\run.cmd` builds React, packages Java and serves everything
at `http://127.0.0.1:8080` (`-BuildOnly` prepares artifacts without starting a server).

Optional environment values:

| Variable | Used by |
|---|---|
| `ANTHROPIC_API_KEY` | scan assistant (Claude) |
| `GROQ_API_KEY` / `GROQ_MODEL` | AI tutor |
| `VITE_OPENSEARCH_URL` | System Logs link (build time) |
| `CYBERQUEST_BACKEND_URL` | Vite proxy target (default `http://127.0.0.1:8080`) |

`application.properties` contains non-secret defaults. Copy `.env.example` to `.env` for
local values and export them before starting the app; `.env` is gitignored.

---

## Command line

One command turns a folder of Nmap XML files into the two official CSV files — no network,
no UI, no running server:

```bash
./mvnw -q -DskipTests package          # Windows: mvnw.cmd -q -DskipTests package
java -jar engine/target/engine-0.1.0-SNAPSHOT.jar <xml-folder> <output-folder>
# same result from the application JAR:
java -jar app/target/cyberquest.jar analyze <xml-folder> <output-folder>
```

Writes `<output-folder>/findings.csv` (`file,ip,port,finding_code,severity`) and
`<output-folder>/scores.csv` (`file,network_score`), UTF-8 without BOM, LF line endings.
An unreadable file gets `ERROR` in `scores.csv`; other files are still processed. Exit code
0 means both CSV files were written, including per-file `ERROR` rows.

Live scan from the command line, through the same `ScopeGuard` as the UI:

```bash
java -jar app/target/cyberquest.jar live <target> --confirm --out <output-folder>
# optional: --cyberquest.nmap.binary=<path> --cyberquest.team-name=<name> --cyberquest.scan.allowlist=<cidr,...>
```

Without `--confirm` the scan is refused (`CONFIRM_REQUIRED`). Public IPs, host names,
ranges larger than `/24`, targets outside the connected subnet or allowlist, and an SSID
other than `RSH-<team-name>` are refused before Nmap starts. Exit codes: 0 scanned and
exported, 2 refused by the guardrail, 1 Nmap or export failure, 64 usage error. Merged XML
stays in `data/live-scans/`; CSV files go to `<output-folder>`.

Offline guardrail check:

```bash
java -jar app/target/cyberquest.jar guard-check <target> --subnet <cidr> --ssid <ssid> \
  [--team <name>] [--allow <cidr>]... [--confirm]
```

On Windows, `chcp 65001` (or `java "-Dstdout.encoding=UTF-8" -jar ...`) displays the
Romanian console messages correctly; CSV files are always UTF-8.

---

## Testing

Frontend (from `frontend/`):

```bash
npm run typecheck      # tsc --noEmit
npx vitest run         # Vitest + Testing Library + jsdom
npm run build          # typecheck + production build
```

The suite currently covers 22 test files / 159 tests, including auth routing, dashboard,
scan import and validation, findings filters, network map, phishing awareness, logs/e-mail,
account settings, Senior pages and i18n.

Backend (from `cyberquest/`):

```bash
./mvnw -q test
```

Includes engine rules/parsing/CSV tests, API integration tests, auth, EML analysis,
assistant grounding, AI tutor transport and scan guardrails.

End-to-end (from `frontend/`):

```bash
npx playwright test                          # main suite (pairing spec excluded)
npx playwright test --config playwright.ai.config.ts   # isolated AI-tutor suite
```

The AI Playwright config starts its own backend with an empty Groq key and a temporary
database on an isolated port; it does not call Groq or touch the normal database.

---

## Project layout

```
cyberquest/
├── engine/                  # Plain Java: parser, rules, scoring, CSV, CLI, guard, EML
├── app/                     # Spring Boot: API, auth, history, live scan, reports, AI
├── frontend/                # React + Vite + TypeScript + Tailwind
│   └── src/
│       ├── pages/           # routed screens
│       ├── components/      # dashboard, devices, findings, history, report, senior, UI
│       ├── features/network-map/   # world overview + local topology
│       ├── contexts/        # preferences, notifications, mission progress
│       ├── services/        # typed API client and services
│       ├── lib/             # findings, missions, phishing, thresholds, format
│       └── i18n/            # en.ts + ro.ts (typed keys)
├── content/                 # explanations.json, missions.json, phishing.json
├── fixtures/validation/     # Official Validation Set fixtures and expected CSVs
├── lab/                     # Docker targets and real nmap XML captures
├── docs/                    # api.md, technical-summary.md, AI_TUTOR.md, runbooks
├── data/                    # local SQLite database and pairing key (gitignored)
└── scripts/                 # Windows launcher and AI challenge sync
```

---

## Documentation

- [docs/api.md](docs/api.md) — full API contract, errors and examples.
- [docs/AI_TUTOR.md](docs/AI_TUTOR.md) — AI tutor configuration, privacy and limits.
- [docs/assistant-status.md](docs/assistant-status.md) — scan assistant status.
- [docs/technical-summary.md](docs/technical-summary.md) — architecture notes.
- [docs/RUNBOOK-LIVE.md](docs/RUNBOOK-LIVE.md) — live-scan runbook.
- [docs/D9-DEMO-CHECKLIST.md](docs/D9-DEMO-CHECKLIST.md) — demo sequence and screenshots.

---

## Known limitations

- The world map is schematic and decorative; it performs no geolocation and claims no real
  traffic, attacks or global threat data. Private addresses are shown as unlocated.
- Local topology positions are a layout, not verified physical links.
- Live scanning requires Nmap and, on Windows, Npcap plus an administrator terminal.
- Account profile fields are read-only (no backend profile-update endpoint).
- The AI tutor drawer is not mounted in the current workspace navigation; its HTTP APIs are
  available. The scan assistant falls back to built-in rules when no key is configured.
- System log analysis is delegated to an external OpenSearch dashboard; the app does not
  parse log files.
- The server intentionally binds only to localhost and is not hardened for public exposure.

---

## Cross-platform notes

- `.gitattributes` enforces LF for text files and CRLF for Windows scripts.
- All files are UTF-8; the JVM runs with `-Dfile.encoding=UTF-8`.
- CSV output always uses `\n` and explicit `Locale.ROOT` sorting, so Windows and Ubuntu
  produce byte-identical files.
- Avoid adding dependencies without team agreement; the demo laptop may be offline.
