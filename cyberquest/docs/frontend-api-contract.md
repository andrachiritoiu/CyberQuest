# Frontend ↔ backend integration

The real backend contract is now present in `docs/api.md`. The frontend consumes
it through a single adapter layer (`src/services/scanService.ts`) and keeps the
UI's presentation model stable for both mock and real modes.

## Configuration

```env
VITE_API_BASE_URL=
VITE_USE_MOCKS=true
```

- Empty base URL means same-origin. Vite proxies `/api` to
  `http://127.0.0.1:8080` in development; production is served by the backend.
- `VITE_USE_MOCKS=true` uses bundled demo scans only; it never calls the backend.
- `VITE_USE_MOCKS=false` uses the verified endpoints below and never silently
  falls back to mock data.

## Verified endpoints used by the frontend

| Method | Endpoint | Use |
|---|---|---|
| GET | `/api/scans` | Scan history/list |
| GET | `/api/scans/{id}` | Dashboard detail, history, device pages |
| POST | `/api/scans/import` | XML import (`multipart/form-data`, field `file`) |
| GET | `/api/network/info` | Detect the authorized live-scan target |
| POST | `/api/scans/live` | Authorized live scan (`{target, confirm:true}`) |
| GET | `/api/findings/{code}/explanation?lang=ro\|en` | Finding titles/descriptions/remediation |
| GET | `/api/notifications` | Notification Center in real mode |
| POST | `/api/notifications/{id}/read` | Mark a backend notification as read |
| GET | `/api/scans/{id}/compare/{other}` | Documented backend compare contract |

All `POST`/`PUT`/`DELETE` requests still receive `X-CyberQuest-Confirm: 1`
centrally in `apiRequest`. Backend error payloads
`{error_code,message_ro,message_en}` are parsed and localized for the user.

## Adapter mapping

- `status: done` → frontend `completed`; `running`/`failed` are preserved.
- `network_score` → the UI score. A `null` score is never shown as zero. The
  backend does not classify a numeric score, so the UI does not invent a risk
  category; it shows “Status not provided”.
- `scan_id` (numeric) is converted to a string only for URL routing; API calls
  use the original numeric path segment.
- `most_dangerous` and `first_fix_code` are authoritative and drive the priority
  device / first action. If they are `null`, the UI shows an unavailable state.
- Devices use `ip` as the stable UI identifier; `mac_masked` is displayed through
  the existing masking helper; per-device risk is not returned by the backend,
  so it is shown as unavailable rather than derived.
- Ports use `service`/`product`/`version`; only open ports with an `open` state
  are displayed.
- Findings use `ip + code + port + protocol` as the documented comparison key.
  Titles, explanations and remediation steps come from the explanation endpoint
  in both Romanian and English. Evidence is rendered as plain text.
- `RESERVED_IP` and all other finding codes keep the backend severity and copy;
  the UI does not recalculate security assessments.

## History, comparison and notifications

- History fetches the verified list and detail endpoints, then derives display
  counts only. Running/failed scans are excluded from the score trend; null
  scores are excluded rather than treated as zero.
- Before/after uses the stable finding key above and labels disappeared findings
  “No longer detected”, never claiming proven remediation. The backend compare
  endpoint is documented for future richer device/port/unverified views.
- Real mode uses `GET /api/notifications` and `POST /api/notifications/{id}/read`.
  Mock mode derives clearly labeled client-side alerts from bundled scans and
  persists read IDs in `cyberquest.notifications.read`. No email/push delivery is
  claimed.

## Mock demonstration data

Mock mode seeds the original demo scan plus V6a/V6b: V6a = 60/100 with three
findings, V6b = 100/100 with none. The real backend `dev` profile seeds the same
60 → 100 scenario. The comparison therefore shows +40 points, 0 new findings and
3 findings no longer detected in both modes where those fixtures are present.

## Known limitation

The local machine has Java 17, while the merged backend targets Java 21, so the
real backend could not be started here. Real-mode wiring follows the verified
`docs/api.md` contract, but end-to-end live API testing remains to be run on a
Java 21 environment.

## Accessibility/localization (D6)

- Complete RO/EN dictionaries, instant language switching without reload.
- Skip-to-content links in the standard shell and Senior Mode.
- Keyboard-accessible navigation, Radix/shadcn dialogs/menus, native selects.
- Visible focus states, icon-button labels, text-labelled severity/status badges.
- Family hides raw technical error diagnostics; backend messages are localized.
- Lighthouse Accessibility = 100 on Dashboard and Senior Mode.
