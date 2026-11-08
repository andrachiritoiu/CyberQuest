# CyberQuest

CyberQuest is a 24-hour hackathon project with a Java 21 + Spring Boot 3 backend
and a React frontend. The detection engine is a plain Java library, deliberately
free of Spring, so it can be built and tested on any teammate laptop and run from
the command line.

## Prerequisites

- **JDK 21** (`java -version` must report 21).
- **No global Maven install required** — use the committed Maven Wrapper.
- **Node.js 20+ and npm** — only needed to build the frontend.
- **Docker + Docker Compose** — only needed for the local laboratory targets.
- **nmap** — only needed for live scanning.
- **gitleaks** — for the secret scan required before merge and upload.

## Build and test

From this directory (`cyberquest/`):

```bash
# Linux / macOS
./mvnw -q test

# Windows
mvnw.cmd -q test
```

`test` builds and tests both Maven modules:

- `engine/` — plain Java 21 and JUnit 5; no Spring dependency.
- `app/` — Spring Boot 3 API and persistence.

The wrapper downloads Maven 3.9.9 on first use, so the first run needs network
access. Later runs can use the local Maven cache (important for the offline demo).

## Command line (FR-15)

One command turns a folder of Nmap XML files into the two official CSV files.
It needs no network, no UI and no running server:

```bash
./mvnw -q -DskipTests package          # Windows: mvnw.cmd -q -DskipTests package
java -jar engine/target/engine-0.1.0-SNAPSHOT.jar <xml-folder> <output-folder>
# same result from the application JAR:
java -jar app/target/cyberquest.jar analyze <xml-folder> <output-folder>
```

It writes `<output-folder>/findings.csv` (`file,ip,port,finding_code,severity`) and
`<output-folder>/scores.csv` (`file,network_score`), UTF-8 without BOM, LF line endings.
An unreadable file gets `ERROR` in `scores.csv` and the other files are still processed.
Exit code 0 means both CSV files were written, including per-file `ERROR` rows.

Live scan from the command line, through the same `ScopeGuard` as the UI
(official Nmap options, real network detection, no database writes):

```bash
java -jar app/target/cyberquest.jar live <target> --confirm --out <output-folder>
# optional: --cyberquest.nmap.binary=<path> --cyberquest.team-name=<name> --cyberquest.scan.allowlist=<cidr,...>
```

Without `--confirm` the scan is refused (`CONFIRM_REQUIRED`). Public IPs, host names,
ranges larger than /24, targets outside the connected subnet or the allowlist, and an SSID
other than `RSH-<team-name>` are refused before Nmap starts. Exit codes: 0 scanned and
exported, 2 refused by the guardrail, 1 Nmap or export failure, 64 usage error.
The merged XML stays in `data/live-scans/`; the CSV files go to `<output-folder>`.

Offline guardrail check (no network access): `java -jar app/target/cyberquest.jar guard-check
<target> --subnet <cidr> --ssid <ssid> [--team <name>] [--allow <cidr>]... [--confirm]`.
On Windows, `chcp 65001` (or `java "-Dstdout.encoding=UTF-8" -jar ...`) shows the Romanian
console messages with correct diacritics; the CSV files are always UTF-8.

## AI assistant (FR-12)

The **Agent** page has an assistant that answers questions about one scan, for example
"is it safe that my printer has port 9100 open?". Endpoint: `POST /api/assistant/ask`
(see [docs/api.md](docs/api.md)).

- **With Claude:** set `ANTHROPIC_API_KEY` in the terminal that starts the backend, never in files
  or the browser. In PowerShell, enter it at a hidden prompt so its value is not stored in shell history:

  ```powershell
  $assistantKey = Read-Host 'ANTHROPIC_API_KEY' -AsSecureString
  $env:ANTHROPIC_API_KEY = [System.Net.NetworkCredential]::new('', $assistantKey).Password
  Remove-Variable assistantKey
  java "-Dfile.encoding=UTF-8" -jar app\target\cyberquest.jar
  ```

  Run this from `cyberquest/`, after building the application as described below.
  Optional settings in `application.properties`: `cyberquest.assistant.model` (default
  `claude-opus-5-5`), `effort`, `timeout-seconds`, `enabled`.
- **Without a key** (or with `--cyberquest.assistant.enabled=false`, offline, on a timeout or an
  error) the assistant answers from built-in rules in Romanian and English: most dangerous device,
  first step, what a finding code means, open ports on an IP or a port, the score. Otherwise it
  says the scan does not show the information.
  To force offline mode in the same terminal:

  ```powershell
  Remove-Item Env:ANTHROPIC_API_KEY -ErrorAction SilentlyContinue
  java "-Dfile.encoding=UTF-8" -jar app\target\cyberquest.jar --cyberquest.assistant.enabled=false
  ```
- **Data sent to the LLM:** only the selected scan's open ports, services, findings, score and the
  difference from the previous scan. No MAC addresses. Hostnames, banners and page titles are
  treated as untrusted data (control characters removed, truncated, kept inside a data block).
  Large scans use a bounded evidence context explicitly marked as partial; omitted data is unknown,
  rather than proof that a device, port or finding is absent.
- **Grounding:** an LLM answer that mentions an IP, port or finding code not in the scan, a CVE or a
  phone number is replaced by the rule-based answer. Each answer says whether it came from AI or from
  the built-in rules.
- **Findings, severities and the score never depend on the LLM**; the CLI and the CSV files are unaffected.
  The conversation is kept only in the page's memory and is never saved. Changing the scan or deleting
  the history clears the chat, including pending replies. Audit records contain only the scan ID,
  answer source and duration; neither questions nor scan contents are logged.

## Run the application

```bash
./mvnw -q -DskipTests install
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar
# Windows PowerShell: java "-Dfile.encoding=UTF-8" -jar app\target\cyberquest.jar
```

The app refuses to start if `file.encoding` is not UTF-8 (`spring.mandatory-file-encoding`).
Add `--spring.profiles.active=dev` to load two demo scans into an empty history.

The server deliberately binds only to localhost:

```
http://127.0.0.1:8080
```

For local frontend development against the Vite dev server:

```bash
./mvnw -q install -DskipTests
./mvnw -pl app spring-boot:run -Dspring-boot.run.profiles=dev
```

The `dev` profile allows `http://localhost:5173` and `http://127.0.0.1:5173`
in addition to same-origin requests. Production/demo runs use the default
profile and only accept localhost origins.

## Frontend

The frontend lives in `frontend/` (React + Vite + TypeScript + Tailwind).
Install dependencies in the same environment that runs Vite. Windows and WSL
need different native Rolldown/Tailwind packages and cannot share an installed
`node_modules` directory. When switching environments in a shared checkout,
stop Vite and run `npm ci --include=optional` in the destination environment.
Keep the committed `package-lock.json`; it includes the Linux and Windows bindings.

Build it and place the output in the Spring static resources:

```bash
cd frontend
npm ci
npm run build
```

The built application is served by Spring; the demo uses a single jar and a
single process. See the team runbook for the final one-command startup script.

## Configuration and secrets

- `app/src/main/resources/application.properties` contains non-secret defaults.
- Copy `.env.example` to `.env` for local values, then export them before
  starting the app. `.env` is gitignored.
- API keys belong only in environment variables — never in source, prompts,
  fixtures, or commit messages.
- The API listens on `127.0.0.1` only. `Origin` and `Host` are validated, and
  live scans plus history deletion require explicit confirmation.

## Security checks

Run gitleaks before every merge and before the final upload:

```bash
# Scan the working tree
gitleaks dir . --config .gitleaks.toml

# Scan git history as well
gitleaks git --config .gitleaks.toml
```

The configuration extends gitleaks' default rules and currently has no
path-wide allowlists.

## Project layout

```
cyberquest/
├── engine/                  # Plain Java: parser, rules, scoring, CSV, CLI, guard
├── app/                     # Spring Boot: API, history, live scan, security, reports
├── frontend/                # React + Vite + TypeScript + Tailwind
├── content/                 # explanations.json, missions.json, phishing.json
├── fixtures/validation/     # Official Validation Set fixtures and expected CSVs
├── lab/                     # Docker targets and real nmap XML captures
├── docs/                    # api.md, technical-summary.md, RUNBOOK-LIVE.md
├── .env.example
├── .gitattributes
├── .gitignore
├── .gitleaks.toml
├── mvnw / mvnw.cmd
└── pom.xml
```

## Cross-platform notes

- `.gitattributes` enforces LF for text files and CRLF for Windows scripts.
- All files are UTF-8; the JVM runs with `-Dfile.encoding=UTF-8`.
- CSV output always uses `\n` and explicit `Locale.ROOT` sorting so Windows and
  Ubuntu produce byte-identical files.
- Do not add new dependencies without team agreement; the demo laptop may be
  offline.
