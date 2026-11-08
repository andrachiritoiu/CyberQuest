> UPDATE: the user subsequently approved an additive host integration at `/network-map`. See `../frontend/src/features/network-map/INTEGRATION.md` for the applied integration and exact minimal edits. The standalone preview/source below remains preserved; earlier “not applied” wording describes its original standalone handoff.

# Integration handoff — not applied to the existing frontend

All implementation is isolated in `cyberquest/smart-home-topology/`. This location was chosen instead of putting a nested preview under the host's `src/`: the host TypeScript build includes that directory and could accidentally compile preview/tests with incompatible dependencies. No host route, sidebar, package.json, lockfile, CSS, authentication, Senior Mode, Kids Academy, Java, API or database file has been edited.

## 1. Source reuse

Copy the module's `src/` into a dedicated host feature folder, **excluding `src/preview/` and `src/tests/`**. Preserve `data/DemoDataProvider.ts`: the module uses it only for an explicit, separate demo action. Do not copy the preview root, index.html, Vite configuration, package.json, lockfile, node_modules or dist over host files.

Use the host's existing React/ReactDOM/Lucide. No router, graph framework, animation runtime, 3D engine, new font service or API dependency is required. Preserve the new `src/motion/` helpers and `InvestigationRail.tsx` when copying the feature. This isolated preview is built/tested on React 18; the host uses React 19. Standard supported hooks are used, but run the host typecheck/build/tests after source integration. Source-copy integration avoids a second React runtime. The package exports here point at TypeScript source, not a precompiled npm library.

Import `styles.css` once. Every public selector is scoped to `.cq-topology`, all custom tokens begin `--sht-`, and animations use `sht-` names. No public body/:root reset exists. Never import `preview/preview.css` into the host. Global host styles can still cascade inward, so review visuals after integration. Preference changes inside this component do not change host preferences.

## 2. Existing frontend ScanResult

```tsx
import { SmartHomeTopology, fromFrontendScan } from './features/smart-home-topology';
import './features/smart-home-topology/styles.css';

// existingScan is already loaded through the host's existing data/authorization flow.
const topology = fromFrontendScan(existingScan);

<SmartHomeTopology
  key={topology.scanId ?? 'no-id'}
  scan={topology}
  initialLanguage="ro"
  initialAudience="beginner"
  initialDeviceId={selectedDeviceId}
  onOpenFixLab={context => {
    // Host decides how to navigate, and only if FixLab is actually connected.
    // Preserve context.scanId, source, device and finding.
    // Example: setSelectedLearningContext(context), then open your approved feature.
  }}
/>
```

This matches the inspected normalized frontend fields: `scan_id`, `status`, `isMock`, `network.subnet`, `network.gatewayIp`, `score.value`, `devices[].id/name/hostname/category/ipAddress/vendor/ports`, and `findings[].id/deviceId/code/severity/port/protocol/evidenceLine`. Device ports in that existing contract explicitly represent already-filtered open ports. Do not feed arbitrary unfiltered parser ports through that adapter.

IDs from the frontend are used directly. Multiple codes on the same port remain separate; TCP/UDP is preserved. Unknown future finding codes are shown with a missing-guidance diagnostic rather than fabricated educational content. Missing severity remains unknown.

## 3. Raw backend response

```tsx
import { fromBackendScan } from './features/smart-home-topology';
const topology = fromBackendScan(alreadyLoadedApiResponse, {
  gatewayIp: alreadyKnownGatewayIp, // optional; never guessed
});
```

The inspected backend response uses `scan_id`, `status`, `network`, `network_score`, `devices[].ip/hostname/type/vendor/ports`, and top-level `findings[].ip/code/severity/port/protocol/evidence_id/evidence`. Status `done` maps to completed; `OK/completed`, `running/RUNNING`, `error/ERROR/failed` are also recognized; unrecognized or absent status is unknown. Only ports with state **exactly `open`** are included. Closed/filtered/missing-state ports are not treated as open.

Findings join by exact unique supplied IP. Duplicate host IPs are not silently merged: affected findings stay in `unassignedFindings` and a diagnostic is displayed; those ambiguous hosts are marked unassessed. Absent/unmatched IPs also remain unassigned. IPv4/IPv6 strings are preserved, with no DNS. Equivalent IPv6 textual forms are not canonicalized: the backend should supply consistent identity strings. The adapter does not reclassify devices from vendor, hostname or port numbers. It maps supplied `computer` to a generic computer/desktop icon and `nas` to a server icon as a presentation convention, preserving `reportedType` verbatim.

If raw records lack IDs, fallback IDs include scan identity and source row index. They are stable for the same response order, not a persistent cross-scan identity policy. Explicit duplicate IDs raise a clear error. Catch adapter errors and show the host's existing error UI. Missing essential arrays/invalid ports fail instead of silently fabricating a successful empty scan. Malformed/unrecognized optional fields are left unavailable; a new score is never calculated.

Nested Java engine Device findings are not the same wire shape as the backend's flat response. Use the actual backend DTO adapter above or construct `TopologyScan` explicitly from trusted engine records. Match service metadata by BOTH port and protocol. Do not guess services from port numbers.

## 4. Public prop contract

- `scan?: TopologyScan | null`: supplied scan, or no-data state. The component never automatically invents real data. A user can explicitly explore a separate labeled demo and return to the supplied data.
- `initialLanguage?: 'ro' | 'en'`, `initialAudience?: 'beginner' | 'senior' | 'advanced'`, `initialDeviceId?: string`: mount defaults, not controlled props. Remount with a scan key for a new scan session.
- `onOpenFixLab?: (context: FindingContext) => void`: called only by the learning button, with exact scan/source/device/finding context. No new route or endpoint is assumed. The button is disabled and explains the missing integration if omitted. Demo contexts remain labeled demo; the host must not turn them into real scan records.

`TopologyScan` includes explicit provenance, status, supplied score, devices, unassigned findings and diagnostics. `TopologyDevice.assessed` distinguishes completed supplied finding evaluation from missing/incomplete evaluation. All types are exported through `src/index.ts` and use readonly scan collections. Runtime adapters make fresh device/port/finding objects and do not mutate source data.

The module stores only ephemeral selection, locale, audience, graph viewport and virtual scene state in React. Scene state resets when changing finding/device/scan; language/audience switches preserve it. The Device/Risk Story tab switch preserves the current story state. Risk stories now use five stages rather than showing every control at once; warning badges open the first non-informational supplied finding (otherwise the first finding), preserving input order. This is a presentation convention, not a new first-fix/risk ranking rule. No network calls, storage, login, user identity, XP, mission progress or device changes are implemented.

## 5. Responsible visualization policies

- Central router = deterministic illustrative placement, not an assertion of actual gateway identity. If no supplied router exists, use an abstract schematic center. A supplied gateway can choose a matching supplied router.
- Layout is sorted by device ID using a locale-independent lexical comparison. Small sets use separated radial slots; larger sets use spaced rows, reserving center space. Zoom/pointer pan, labeled pan buttons, fit and a searchable dropdown support larger graphs. Labels are truncated visually with full accessible names.
- Drawn lines/pulses are illustrative; never label them actual traffic, active connections, internet reachability or rooms.
- Color is accompanied by text/status symbols. Informational SSH is distinct from a high-risk warning. “No findings” never means guaranteed secure.
- Potential/safer scenes show hypothetical configuration choices. Slider percent blends the educational illustration; it is not a security/risk percentage. Changing a scene never changes the source finding or supplied network score.
- Real verification belongs to the existing authorized scan flow. No disappearance, failed scan, virtual setting or lesson alone establishes remediation.

## 6. Before host integration is accepted

- The teammate chooses routes/menus/entry points; none are added in this contribution.
- Content owner reviews the RO/EN adaptation and conditional remediation text; this does not replace approved MissionTemplate data or invent a persistent lesson API.
- Backend owner confirms input provenance, scan status and identity consistency, especially duplicate hosts/IPv6 textual aliases.
- Run the host build/tests and visually review existing theme cascade, screen sizes, keyboard/assistive tech, focus, touch drag, native range arrows, reduced motion and available speech voices.
- For very large networks, profile on demo hardware; no blanket smooth-performance claim or official validation certification is made for this UI.

## Isolated commands

```bash
cd cyberquest/smart-home-topology
npm ci
npm test
npm run build
npm run dev
```

Preview: http://127.0.0.1:5176/. Existing application: http://127.0.0.1:5174/. These are separate applications; no changes in this document have been applied to the teammate's frontend.

## Premium interaction handoff

- Investigation rail contains keyboard-operable Device/Risk Story tabs (arrows, Home, End); no host navigation is modified.
- Each Risk Story has five stages. Stage 1 preserves supplied device, IP, raw severity, port/protocol and exact matching service/version. Service lookup requires both port and protocol. Advanced mode also shows escaped evidence.
- Stage 2 is a conditional consequence illustration. Stage 3 contains virtual protection switches. Stage 4 offers the native range comparison. Stage 5 offers safe remediation guidance and the existing optional FixLab callback. No completion or remediation state is sent to the backend.
- In Senior mode, stage 3 displays one virtual control at a time; Continue advances through those controls before entering comparison. Choices need not be perfect to explore the comparison: partial states remain labeled partial.
- Selection motion uses a small module-owned damped spring updating only an inner SVG transform through requestAnimationFrame. No React state changes per animation frame. Cleanup cancels pending frames; reduced-motion skips the spring.
- Spotlight gradients update element-local CSS variables; all rules stay under `.cq-topology`. No dynamic styles leak to host cards.
- Decorative particles are capped at 12; more than 40 devices disables float/spring effects. This is a rendering budget, not a claim of benchmarked performance on every laptop.
- No changes were made to this module's public SmartHomeTopology prop contract or to teammate dependency files. Browser QA tools are installed only under ignored `.verification/`; they are not a runtime dependency and must not be copied into the frontend.

See [VERIFICATION.md](VERIFICATION.md) for current checks and [DESIGN-NOTES.md](DESIGN-NOTES.md) for consulted resources.
