> Current page refinement: the map now uses pseudo-3D vector objects, compact metrics and direct Remediation guidance instead of making users traverse Risk Story first. See [REFINEMENT.md](REFINEMENT.md) for current behavior, changed feature files and verification. The route/service/auth integration below remains unchanged.

# Additive Network Map integration

## Restoration reference and preserved work

Inspected current HEAD `f8a41c4` (Integrate session authentication with CyberQuest dashboard), recent commits, full status/diff and the SHA-256 starting snapshots. The prior visual work was isolated under `cyberquest/smart-home-topology/`; it had not replaced any original frontend page. No original frontend file required restoration. No branch switch, reset, clean, revert, commit or push was performed.

The existing uncommitted `Header.tsx` change adds `flex-wrap` to its action row. It predates this integration and was preserved byte-for-byte. Starting copies of registration files, the original diff and tracked-file hashes are retained under ignored `smart-home-topology/.verification/integration-backup/`.

## Exactly four existing files changed by this integration

- `src/App.tsx`: one import and one route inside the existing authenticated workspace and AppLayout.
- `src/config/navigation.ts`: one Network icon/entry included in Family, Enterprise and title lookup. Existing items and their relative order remain unchanged. Sidebar.tsx itself is unchanged.
- `src/i18n/en.ts`: adds `nav.networkMap = Network Map`.
- `src/i18n/ro.ts`: adds `nav.networkMap = Harta rețelei`.

No original page, layout, global CSS, authentication implementation, dependency manifest/lockfile, API, engine or SQLite file was changed.

## New feature files and entry points

- `NetworkMapRoute.tsx`: lazy route boundary using the original LoadingState. Map code/CSS is loaded only when this route is visited.
- `NetworkMapPage.tsx`: existing `useSelectedScan`, `usePreferences`, LoadingState/ErrorState and a pure map adapter.
- `network-map.css`: wrapper-only embedding adjustments. Hides the visualization's standalone brand header; the original app header/sidebar remain intact. All rules begin `.network-map-page`.
- `visualization/`: feature-local evolved copy of the preserved standalone module, including components, data, content, motion helpers, scoped styles, types and adapters. Excludes its React root, preview, package files and tests. It uses the host React 19/Lucide runtime; no duplicate React dependency.
- `NetworkMapPage.test.tsx`: page, query/context and menu preservation tests.
- `ScanServiceIntegration.test.ts`: actual existing service-to-adapter tests with synthetic wire responses and mocks disabled only inside the tests.
- `FILES.md`: complete new-file list.

## Open the page

Existing dev server: **http://127.0.0.1:5174/network-map**. Use the original Login/Register flow. The route remains behind RequireAuth.

Select a supplied scan with **/network-map?scan_id=ID**, matching the existing Devices convention. Without that query, the original hook resolves the latest available scan. It reuses bounded running-scan polling and error/retry handling. No new endpoint, API request implementation or authentication path was invented.

For restarting the original frontend (Node 22+):

```bash
cd cyberquest/frontend
npm install
npm run dev
```

Use the repository's existing backend startup procedure; this feature does not change it.

## Actual data and demo behavior

The map adapts the existing normalized ScanResult using `fromFrontendScan`. Device IDs, findings, scan identity, raw severity, evidence and supplied score are retained; services match by port and protocol in Risk Story. Simulations never change any finding or score.

Data mode follows the existing scan service. The checked-in local configuration says VITE_USE_MOCKS=true, but the already-running dev server was observed using the real API path (a startup environment override can take precedence). Neither setting was changed. Real API responses are rendered when provided; host fixtures retain isMock provenance and are labeled demo. The map can additionally offer its explicitly separate synthetic demonstration without replacing the scan or creating scan records.

No-data/error states do not fabricate hosts or findings. Unknown codes in older host mock fixtures remain visible with missing-guidance diagnostics; they are never silently mapped to an official rule. The separate topology demo contains examples of the current 15 official codes.

Host RO/EN preferences initialize the page. A language/mode change remounts this ephemeral educational session so all map labels follow host settings. Enterprise defaults to Advanced; Family defaults to Beginner. The page's own audience selector still offers Senior. Original Senior Mode/Kids Academy remain separate unchanged routes.

FixLab was not integrated into the host, so its callback is intentionally omitted and the learning handoff is explicitly disabled. No invented route or fake successful action.

## Verification

- `npm test` at original integration: **18 passed** (current refinement: **52 passed**), including all 5 existing authentication tests, 11 page/navigation tests and 2 existing-service/API-adapter tests.
- `npm run build`: **passed** on Node 22. Vite reports the main chunk over 500 kB; the new map has its own lazy JS/CSS chunk. No unrelated bundle refactor was performed.
- Chromium: **15 integration checks passed**, zero page JavaScript errors. Original /scan, /devices, /history, /academy, /senior and /settings render; login/registration/auth guard preserved; new sidebar → map → warning → story → comparison works; scan_id respected; 390 px layout has no horizontal overflow.
- Dashboard main-content screenshots are byte-identical before/after visiting Network Map, verifying the new map CSS does not restyle it.
- Browser session and API responses were intercepted synthetic fixtures, clearly labeled in the screenshot. No actual login, scan execution, database write or live remediation was performed. This is not certification of a real lab scan or all backend operations.
- Existing tracked-file protection check permits only the four registration/translation files above; Header.tsx matches its starting hash and every other original tracked file remains unchanged.

Normal frontend tests need no new dependency. The tests stub unchanged common presentation components because the existing Vitest config lacks the production @ alias; browser checks exercise those actual components. Existing test/configuration files were not edited.

The standalone module and its prior 89 tests remain preserved separately. Changes to either visualization copy should be reviewed/synchronized deliberately; no cross-project node_modules or runtime imports are used.
