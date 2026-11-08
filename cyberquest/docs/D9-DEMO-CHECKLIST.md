# D9 — Final integration, demo checklist

Verified final integration for CyberQuest. The application runs entirely on
`127.0.0.1`; no external font, CDN or API is required at runtime.

## Prerequisites

- JDK 21 (the repository targets Java 21)
- Maven wrapper (`./mvnw` / `mvnw.cmd`)
- Node.js 20+ and the frontend dependencies already installed
- A browser: Chrome/Edge, Firefox

## Offline run

```bash
# terminal 1 — backend with prepared demo scans
./mvnw -q -DskipTests install
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar --spring.profiles.active=dev

# terminal 2 — frontend
cd frontend
npm run dev
```

Open `http://127.0.0.1:5174` and create a local account from **Create an
account**. Accounts and preferences are local SQLite/localStorage only; no
credentials are committed.

The `dev` profile seeds two demonstration scans only when scan history is
empty (`lab_before.xml` → 60, `lab_after.xml` → 100). For a richer topology and
findings demo, import validation XML files through **Network Scan → XML
import** (for example `V2_smart_home.xml` and `V6a_before.xml` from the local
validation set).

## Repeat the demo from a clean state

1. Stop the backend.
2. Back up and remove the local database:
   ```bash
   mkdir -p data/d9-backup
   mv data/cyberquest.db data/d9-backup/cyberquest.db.$(date +%s)
   rm -f data/cyberquest.db-wal data/cyberquest.db-shm
   ```
3. Start the backend again with `--spring.profiles.active=dev`.
4. Create a fresh local account and import the desired validation XML files.

This was executed during D9: a fresh database re-seeded the two demo scans,
registration succeeded, and the V2/V6a imports produced the expected findings,
devices and topology.

## Suggested demo sequence (about 8 minutes)

1. **Register/Login** — choose Family or Enterprise account type; show local password/session protections.
2. **Enterprise dashboard** — score, status, priority asset, findings, scan trace.
3. **Findings** — severity/device/code filters, sorting, evidence detail and XML excerpt.
4. **Network Map** — schematic world overview → unlocated **My Network** → existing local topology → full device details; then Back to world map.
5. **Email Findings** — honest unavailable log tab, then upload
   `docs/demo-data/d9-phishing-sample.eml`; show inert defanged links,
   limitations and the local threshold. `d9-clean-sample.eml` demonstrates the
   no-clue caution state.
6. **Phishing Awareness** — open it from Kids Academy in Family mode, complete four scenarios
   and show the 100% score; emphasize it is separate from the network score and Kids XP.
7. **Family experience** — the account type selects the workspace (no mode toggle);
   switch language/theme; show the Family dashboard, Kids Academy, Senior Mode.
8. **Profile / Notifications / History** — bottom-left account menu, sidebar unread badge,
   D5 Notification Center, scan comparison and PDF report.

## Prepared inputs and screenshots

- `docs/demo-data/d9-phishing-sample.eml` — fictional phishing message with
  reserved `.example`/`.invalid` domains and a risky-looking attachment name.
- `docs/demo-data/d9-clean-sample.eml` — fictional low-indicator message.
- `docs/screenshots/d9/` — login, Enterprise dashboard/findings/world map/email,
  Family dashboard (RO), Kids Academy (RO), Phishing Awareness results, mobile,
  and Ubuntu Chromium evidence.

## Verification evidence

- Chrome: full route sweep (Enterprise + Family + Academy + Senior + mobile).
  Zero console errors, zero failed local requests, zero external requests, no
  horizontal overflow at 390 px.
- Firefox (Playwright, Windows): authenticated Enterprise/Family routes, real
  EML upload, mobile checks, external network blocked — zero console errors and
  zero external requests.
- Ubuntu 24.04 WSL + Chromium (Playwright): authenticated dashboard/findings/
  network map/logs/phishing, real EML upload, Family/Academy/Senior, mobile checks
  — zero console errors, zero failed requests, zero external requests.
- Lighthouse (desktop) on dashboard, findings, Network Map, phishing awareness and
  Kids Academy: Accessibility 100, Best Practices 100, SEO 100.
- Frontend: `npm run typecheck`, `npx vitest run` (126/126), `npm run build`.

## Known limitations

- No backend endpoint exists for Windows/Linux log analysis; the page shows an
  explicit unavailable state and never uploads or fabricates logs.
- Email analysis accepts `.eml` up to 1 MB. It returns indicators, not a verdict;
  no links/attachments are opened and no DNS/signature verification is performed.
- The notification threshold is a local page highlight
  (`cyberquest.analysis.threshold.v1`); server-side alerts remain in the existing
  Notification Center.
- The frontend has no mock mode; all data paths use the real local API.
- Ubuntu testing ran in WSL with an environment-only proxy/origin configuration;
  no committed configuration was changed to support it.
