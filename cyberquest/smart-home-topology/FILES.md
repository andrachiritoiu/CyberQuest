# Module file manifest

All 44 deliverable files remain inside `cyberquest/smart-home-topology/`.

```text
.gitignore
DESIGN-NOTES.md
FILES.md
INTEGRATION.md
README.md
VERIFICATION.md
index.html
package-lock.json
package.json
screenshots/premium-desktop.png
screenshots/premium-mobile.png
screenshots/premium-risk-story.png
src/SmartHomeTopology.tsx
src/adapter.ts
src/components/AnimatedConnection.tsx
src/components/AudienceSelector.tsx
src/components/BeforeAfterComparison.tsx
src/components/DeviceDetailsPanel.tsx
src/components/DeviceIcon.tsx
src/components/InvestigationRail.tsx
src/components/Narration.tsx
src/components/NetworkDeviceNode.tsx
src/components/RiskImpactVisualizer.tsx
src/components/RiskScenarioRenderer.tsx
src/components/SecurityAlertBadge.tsx
src/components/SecurityOverviewPanels.tsx
src/components/TopologyCanvas.tsx
src/content/guidance.json
src/content/scenarios.ts
src/content/ui.ts
src/data/DemoDataProvider.ts
src/graph/model.ts
src/index.ts
src/motion/useReducedMotion.ts
src/motion/useSpringScale.ts
src/preview/main.tsx
src/preview/preview.css
src/styles.css
src/tests/interactions.test.tsx
src/tests/model.test.ts
src/tests/setup.ts
src/types.ts
tsconfig.json
vite.config.ts
```

New in this refinement: `InvestigationRail.tsx`, the two `src/motion/` hooks, `DESIGN-NOTES.md` and the three Chromium screenshots. Existing module graph/story components, scoped CSS, interaction tests and documentation were updated. No teammate application file was edited.

Ignored local artifacts: `node_modules/`, `dist/`, `.verification/` (protection hashes, browser tools/binaries/scripts/results and intermediate captures). Do not copy them into the host frontend.

See [VERIFICATION.md](VERIFICATION.md), [INTEGRATION.md](INTEGRATION.md), [DESIGN-NOTES.md](DESIGN-NOTES.md).
