# Network Map feature files

All 40 feature files are confined to `src/features/network-map/`.

```text
FILES.md
INTEGRATION.md
NetworkMapPage.test.tsx
NetworkMapPage.tsx
NetworkMapRoute.tsx
REFINEMENT.md
RemediationPanel.test.tsx
ScanServiceIntegration.test.ts
network-map.css
screenshots/depth-demo-ro-desktop.png
screenshots/depth-demo-ro-mobile.png
screenshots/depth-remediation-desktop.png
screenshots/depth-remediation-mobile.png
visualization/SmartHomeTopology.tsx
visualization/adapter.ts
visualization/components/AnimatedConnection.tsx
visualization/components/AudienceSelector.tsx
visualization/components/BeforeAfterComparison.tsx
visualization/components/DeviceDetailsPanel.tsx
visualization/components/DeviceIcon.tsx
visualization/components/DeviceIllustration.tsx
visualization/components/InvestigationRail.tsx
visualization/components/Narration.tsx
visualization/components/NetworkDeviceNode.tsx
visualization/components/RemediationPanel.tsx
visualization/components/RiskImpactVisualizer.tsx
visualization/components/RiskScenarioRenderer.tsx
visualization/components/SecurityAlertBadge.tsx
visualization/components/SecurityOverviewPanels.tsx
visualization/components/TopologyCanvas.tsx
visualization/content/guidance.json
visualization/content/scenarios.ts
visualization/content/ui.ts
visualization/data/DemoDataProvider.ts
visualization/graph/model.ts
visualization/index.ts
visualization/motion/useReducedMotion.ts
visualization/motion/useSpringScale.ts
visualization/styles.css
visualization/types.ts
```

Current refinement adds DeviceIllustration.tsx, RemediationPanel.tsx, RemediationPanel.test.tsx, REFINEMENT.md and four screenshots. Existing feature-local topology, layout/display ordering, inspector, rail, styles and page tests were updated. No existing route, sidebar, other page, shared configuration or dependency file changed during this refinement.

See [REFINEMENT.md](REFINEMENT.md) and [INTEGRATION.md](INTEGRATION.md).
