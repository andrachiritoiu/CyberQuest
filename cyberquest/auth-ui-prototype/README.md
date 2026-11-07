# CyberQuest local account UI

React + TypeScript + Vite UI connected to the existing Spring Boot backend and SQLite.
The Java engine and existing scan tables are unchanged. Requires Node 18.19+ and Java 21.

## Run locally

From `cyberquest/`, build the backend (no root Maven changes are needed):

```bash
./mvnw -pl app -am package -DskipTests
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar \
  --server.port=8081 \
  --cyberquest.security.extra-origins=http://127.0.0.1:5173,http://localhost:5173
```

In a second terminal:

```bash
cd cyberquest/auth-ui-prototype
npm install
npm run dev
```

Open http://127.0.0.1:5173/#/register to create your own account. Registration signs
in the new account; logout and then use http://127.0.0.1:5173/#/login. Refreshing
restores a valid server session. The account page displays the real authenticated
username/email, not a simulated dashboard. Vite proxies `/api` to port 8081. Restart
Vite after configuration changes. Use the same hostname consistently for cookies.

## Database and password storage

When the backend is launched from `cyberquest/`, accounts persist in the ignored
`cyberquest/data/cyberquest.db`, table `auth_users`. Its columns are id, username,
email, password_hash and created_at. The table is added with CREATE TABLE IF NOT
EXISTS: existing scan/history data is not deleted or migrated.

Passwords are NEVER stored in plaintext. The server stores PBKDF2-HMAC-SHA256
hashes with 600,000 iterations, random 128-bit per-password salts, and 256-bit hashes.
Verification uses constant-time hash comparison. There is no password viewing or
recovery endpoint. No credentials/tokens are written to localStorage/sessionStorage.
Accounts survive a server restart; in-memory login sessions do not.

Sessions use HttpOnly, SameSite=Strict cookies, rotate the session ID on signup/login,
expire after 30 minutes of inactivity and are invalidated on logout. Each auth
mutation also requires a session CSRF token and the existing X-CyberQuest-Confirm
header. Auth endpoints return Cache-Control: no-store. Login/signup is limited to
20 attempts per minute per remote address (memory-local limiter; restarting resets it).
For HTTPS deployments enable `CYBERQUEST_COOKIE_SECURE=true`. This configuration is
for the localhost application; public deployment needs a separate security review.

## API

- GET `/api/auth/session`: `{user: {id, username, email} | null, csrf_token}`.
- POST `/api/auth/register`: `{username, email, password}`, returns the session (201).
- POST `/api/auth/login`: `{email, password}`, returns the session (200).
- POST `/api/auth/logout`: invalidates the session (204).

Mutations require `X-CSRF-Token` from session discovery and
`X-CyberQuest-Confirm: 1`. Errors use the existing bilingual API envelope.
Duplicate usernames/emails are rejected without replacing existing passwords.
Emails normalize to lowercase with Locale.ROOT. Server-side registration validation
requires username 3–30 ASCII letters/numbers/underscores/hyphens and a 12–256 character
password with uppercase, lowercase, a number and a symbol. The UI mirrors this policy;
the server remains authoritative. The strength indicator is a requirements checklist,
not an entropy measurement. Login accepts existing nonempty passwords up to 256 chars.

## Integration boundary

Copy `src/components/`, `src/pages/`, `src/auth/`, validation and styles into the
teammate's frontend, adapting routes to its existing router. Wrap it in AuthProvider.
The `:root` CSS tokens and global styles should be merged/scoped into the dashboard.
No new UI framework is used. Google Fonts has system fallbacks for offline demos.

The local scan/history APIs retain their existing localhost authorization policy;
this change does NOT isolate scan history per account or make all existing APIs
require login. Account ownership, dashboard integration, email verification,
password reset and multi-user authorization are separate work. No fake dashboard,
hardcoded user or demo credentials are shipped.

## Verification

```bash
npm run build
npm test
# From cyberquest/:
./mvnw test
```

Frontend tests mock HTTP responses only inside test sources. Backend tests use a
separate in-memory SQLite database to verify actual hashing, duplicate constraints,
login, logout, session rotation, CSRF, and validation without altering local accounts.
