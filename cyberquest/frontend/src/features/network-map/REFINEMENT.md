# Network Map refinement — 2026-11-08

## Scope

Only this feature directory changed. Existing router/sidebar entries, App.tsx, localization dictionaries, original pages, authentication, global styles, package files, Java, backend, scoring, CSV and database were not changed during this refinement. A starting SHA-256 snapshot includes both tracked and untracked files; changes outside this directory are checked against it. Earlier uncommitted work remains intact.

## Visual changes

- New `DeviceIllustration.tsx` contains original SVG objects for router, laptop/desktop/TV, IP camera, printer, NAS/server, hub/IoT, phone and unknown device. Shaded faces, ports/LEDs, lenses/screens, object shadows and perspective platforms add depth without a 3D runtime or raster assets.
- The map adds a shallow spatial floor, radial illumination and layered selection bloom. Existing spring/hover, curved paths, decorative particles, zoom, drag/pan, fit and keyboard controls remain.
- Small networks distribute edge devices around the center rather than leaving them clustered in consecutive six-slot positions. Positions remain schematic; no room or physical wiring inference.
- Large metric cards, three overview/education cards, duplicate footer and page-level audience selector are no longer rendered. A compact row retains device/finding counts and supplied score only when available; diagnostics render only when needed.
- The inspector omits missing hostname/vendor/type rows, summarizes supplied severities and orders existing findings by severity for display. No rule, points or finding set is changed.
- The desktop rail has a bounded scroll area so long guidance does not create a tall blank region beside the canvas. Mobile remains a normal stacked page.

## Direct remediation

Warning badges and finding cards now open `RemediationPanel` immediately. It contains:

1. Actual finding code, device identity, raw supplied severity, port/protocol and service/version when an exact port+protocol match exists. Details expand for technical review.
2. Plain-language explanation; Advanced adds technical limitations/context.
3. One actionable step at a time with Back/Continue and optional “reviewed” checkboxes. Checkboxes mean reading progress only, not completed remediation.
4. Real verification guidance: comparable authorized rescan and settings review; failed scans, absent devices and learning completion do not prove a fix.
5. Contextual help, permission/backup/access warnings and optional reviewed education simulation, lazy-mounted only when expanded.

Guidance exists for all 15 official codes using the feature's existing bilingual content. Unknown legacy codes are not silently converted into official findings or invented reviewed steps; a clear diagnostic requests team guidance. SSH_OPEN remains informational.

The guide-only Beginner/Senior/Advanced selector preserves the current step/read state. Senior increases readability and offers narration, with no panel animation. Host RO/EN preferences still initialize the entire page. The existing host remount-on-language/mode policy is unchanged. No credentials, progress API, XP award, network action or scan-score update is added.

## Checks

- Frontend build: passed. Existing main-chunk size warning remains nonfatal; the feature stays lazy-loaded.
- Full frontend suite: **52 tests passed across 4 files**, including existing authentication and scan-service integration tests and 34 new guidance/vector tests.
- Chromium: **17 integrated checks** passed (route, device/finding association, immediate guidance, local Senior mode, unchanged score, other routes, auth guard, mobile overflow and zero JS errors). Controlled synthetic API responses are intercepted entirely in the browser; no database or real scan operation.
- Additional Romanian/demo checks exercise the existing host language selector, separate labeled demo, no-findings device and immediate Romanian guidance. See the recorded local verification results.
- Dashboard main-content screenshots are byte-identical before/after visiting Network Map, demonstrating that feature CSS does not restyle the existing dashboard.
- Visual captures are in `screenshots/`; API-based captures explicitly say their responses are synthetic. Demo captures remain clearly labeled demo.

Not claimed: physical device or lab verification, actual vulnerability remediation, screen-reader/WCAG certification, all browser/device compatibility or guaranteed frame-rate on arbitrary hardware.

No commit or push.

## Exact file changes in this refinement

Updated feature files:

- `FILES.md`
- `INTEGRATION.md`
- `NetworkMapPage.test.tsx`
- `visualization/SmartHomeTopology.tsx`
- `visualization/components/DeviceDetailsPanel.tsx`
- `visualization/components/InvestigationRail.tsx`
- `visualization/components/NetworkDeviceNode.tsx`
- `visualization/components/TopologyCanvas.tsx`
- `visualization/graph/model.ts`
- `visualization/styles.css`

New feature files:

- `REFINEMENT.md`
- `RemediationPanel.test.tsx`
- `screenshots/depth-demo-ro-desktop.png`
- `screenshots/depth-demo-ro-mobile.png`
- `screenshots/depth-remediation-desktop.png`
- `screenshots/depth-remediation-mobile.png`
- `visualization/components/DeviceIllustration.tsx`
- `visualization/components/RemediationPanel.tsx`
- `visualization/data/DemoDataProvider.ts`

The four additional Romanian/demo browser checks passed: host locale integration, eight-host labeled demo, no-findings compact state and direct Romanian guidance. Total browser checks across both runs: 21.
