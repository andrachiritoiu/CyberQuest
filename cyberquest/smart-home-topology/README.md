> Additive integration is now available in the existing app at `http://127.0.0.1:5174/network-map`. The standalone preview remains separate on 5176. See `../frontend/src/features/network-map/INTEGRATION.md`. No original page was replaced.

# CyberQuest · Smart Home Security Map

An isolated React + TypeScript network illustration and interactive risk education module. **No existing CyberQuest frontend, backend, engine, database, route or shared package file is modified.** The teammate's application remains separate on port 5174.

## Run only this preview

Use Node.js 18+ (Node 22 LTS recommended) and npm:

```bash
cd cyberquest/smart-home-topology
npm install
npm run dev
```

Open **http://127.0.0.1:5176/**. This is a separate, explicitly labeled demo, not a replacement for the current application. Port 5176 is strict: if occupied, the command stops instead of selecting an unexpected port. Ctrl+C stops only this preview.

```bash
npm test
npm run build
npm run preview   # built preview at http://127.0.0.1:4176/
```

## Demonstrate

1. Select the camera, router, smart-home broker or NAS in the graph. Enter/Space also select nodes; the device dropdown provides a mobile and keyboard alternative.
2. Inspect the right panel. Select a finding or its graph warning badge to open the five-stage Risk Story in the right-hand investigation rail.
3. Follow the story: detected facts → possible consequences → virtual protection → simulated comparison → safe real remediation. Toggle controls in stage 3, use the native comparison slider in stage 4, and review one remediation instruction at a time in stage 5. Reset is always available.
4. Switch RO/EN or Beginner/Senior/Advanced. Advanced reveals supplied evidence and port/version data. Senior enlarges controls, removes animation, provides one remediation step at a time and optional browser narration.
5. Zoom, pan using pointer drag or labeled buttons, fit the map and search by name/IP.
6. Select the personal laptop: “no findings reported” is explicitly not a guarantee of security.

The synthetic network uses documentation-range IPs (192.0.2.0/24), eight fictional hosts and examples of all 15 official finding codes. It is not a real capture, official fixture or network scan. Its score is deliberately unavailable rather than invented. The public component never substitutes demo data when a scan is missing; entering the separate demo requires an explicit action.

## Architecture

- `SmartHomeTopology`: orchestration, locale/audience, explicit demo switch and finding context.
- `adapter`: pure adapters for the inspected backend and normalized frontend contracts; no imports from or calls to the host application.
- `graph/model`: deterministic schematic layout, fit/zoom and display-only severity categories.
- `TopologyCanvas`, `NetworkDeviceNode`, `AnimatedConnection`, `SecurityAlertBadge`: SVG interaction, damped-spring selection, illustrative connections and supplied finding statuses.
- `InvestigationRail`, `DeviceDetailsPanel`: accessible Device/Risk Story tabs, actual supplied metadata, open ports, findings and safely escaped evidence.
- `RiskImpactVisualizer`, `RiskScenarioRenderer`, `BeforeAfterComparison`: meaningful state changes for all 15 codes and distinctive scenes for camera, Telnet, MQTT, HTTP, remote desktops, sharing, databases, printers and other categories.
- `SecurityOverviewPanels`, `AudienceSelector`, `Narration`: counts, distribution, educational guidance and presentation preferences.
- `content`: local bilingual teaching copy and scenario metadata, separated from visuals and detection.
- `data/DemoDataProvider`: explicitly synthetic, separate from adapters.
- `preview`: isolated entry point and preview-only body reset.

## Honest interpretation

The graph is schematic. Nmap host discovery does not establish physical locations, direct connections, the actual gateway or packet telemetry. A known router is placed centrally as a visual convention; without one, the center is explicitly abstract. A supplied gateway IP only selects a matching supplied router. No router, service, finding, identity, severity or score is inferred from an IP/port alone.

“High”, “medium”, “low”, “info” and “unknown” are display groupings of provided severities, not new detection or scoring rules. A completed assessment with zero findings is labeled “no findings reported”; incomplete or unavailable assessments are unknown. Unmatched/ambiguous findings remain visible separately instead of being guessed onto a device.

Simulations illustrate conditional consequences, not confirmed exploitation. They do not configure devices, identify unknown hosts, change findings, alter scores, award XP, run scans or persist progress. Hardened services can remain visible. Real remediation requires owner permission, product documentation, a tested management path and comparable authorized validation.

## Integration and limitations

See [INTEGRATION.md](INTEGRATION.md) and [FILES.md](FILES.md). The optional `onOpenFixLab(context)` callback is a handoff only. Without a callback the action is disabled with an explicit integration message. FixLab, host navigation and backend authorization are untouched.

The attachment available in this session contained text, not the referenced screenshot; the design uses the existing CyberQuest navy/cyan/violet palette. No exact screenshot recreation is claimed.

Guidance is a local adaptation of current project explanations plus module-authored conditional RO/EN visual instruction. It is not a vendor manual, a replacement for Person E's reviewed mission catalog, a new official translation or an engine rule change. Have content owners review it before production integration. Future project-content updates do not automatically update this copy.

Verification includes automated DOM tests and Chromium desktop/mobile-viewport visual checks, actual mouse drag, native slider Home/End, responsive overflow checks and reduced motion. These do not certify screen readers, physical mobile devices, other browsers or general performance. Browser/OS speech support and voices vary. Narration reads teaching text only; users may leave it off. Test actual target browsers/mobile devices during integration. Reduced-motion CSS and native control labels are implemented, but no WCAG certification is claimed.

## Premium refinement

The map stays dominant, with a single inline metrics strip, a tabbed investigation rail and differently sized compact overview panels. Nodes use a DOM-only damped spring for selection, with CSS entrance/floating/light effects. Warning badges are independent keyboard controls and launch the actual finding story. Senior mode removes animation and presents one virtual setting at a time.

There are at most 12 graph particles. Networks over 40 devices disable floating/spring motion; reduced-motion preference and Senior mode remove particles entirely. No animation library or design-system runtime was added. See [DESIGN-NOTES.md](DESIGN-NOTES.md).

Screenshots from the real isolated Chromium preview:

- [Desktop topology](screenshots/premium-desktop.png)
- [Camera Risk Story](screenshots/premium-risk-story.png)
- [Mobile Risk Story](screenshots/premium-mobile.png)

The preview browser was stopped after verification. Run `npm run dev` to reopen this independent module; the teammate frontend is not replaced.
