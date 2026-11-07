# CyberQuest frontend with session authentication

Login and registration now live in the main React application, alongside the
existing dashboard, scans, devices, history, academy, and senior pages. The old
`auth-ui-prototype/` remains independent; use this frontend for the integrated app.

## Run

Use JDK 21, Node 22.12+ and a compatible npm (10+). From `cyberquest/`:

```bash
./mvnw -pl app -am package -DskipTests
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar \
  --cyberquest.security.extra-origins=http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:5174,http://localhost:5174
```

The backend listens on its default port 8080. Alternatively use
`--spring.profiles.active=dev`, which also allows the Vite origins. If the
backend must run on another port, keep the dev proxy in sync:
`CYBERQUEST_BACKEND_URL=http://127.0.0.1:8081 npm run dev` (PowerShell:
`$env:CYBERQUEST_BACKEND_URL="http://127.0.0.1:8081"; npm run dev`).

In another terminal:

```bash
cd cyberquest/frontend
npm install --legacy-peer-deps
npm run dev
```

`--legacy-peer-deps` works around the npm peer graph failure encountered with this
dependency set. Build and interaction tests were run after installation. Vite uses
http://127.0.0.1:5174 and proxies `/api` to backend port 8080. The original prototype
can continue on 5173 without a port collision. Keep the same hostname for cookies.

Local session paths:

- `/login`: login, then redirect to `/dashboard` only after a server-confirmed user.
- `/register`: create a persisted account, then redirect to `/dashboard`.
- Other routes: require session discovery before rendering the workspace.
- Header `Sign out`: invalidate backend session, unmount workspace, return to login.

Reloading restores an active session. Invalid credentials, network failures and
expired sessions do not produce fake logins. Passwords/tokens are never written to
browser storage. Shared authentication components are under `src/auth/`; auth CSS
is scoped to `.cq-auth` to preserve the existing dashboard styles and themes.

The dashboard uses actual backend scan data; no bundled mock scans remain. An
empty history is expected until XML is imported or a real authorized scan runs.
For production, build with `npm run build` and serve the built files via the
backend as described by the team's existing packaging workflow.

## Verify

```bash
npm test
npm run build
```

The five auth routing tests use test-only HTTP mocks and a dashboard destination
stub to verify session gates, login/signup navigation, restoration and logout. The
production routes render the existing real dashboard and pages. Backend AuthApiTest
uses real hashing and an isolated in-memory SQLite database. An additional live
proxy check verifies file-backed registration, session discovery, login and logout.

## Boundaries

Users persist in SQLite `auth_users`, while session state is server memory. The
existing scan/history backend remains a shared localhost workspace: frontend route
gates do not add per-account ownership or authorize every existing scan API. Those
backend policy changes require a separate integration task. No dashboard data,
detection rules, official scores or CSV schemas were changed.
