# B6 project-defined policies

These approved CyberQuest heuristics are not official hackathon classification or
risk-ranking requirements. Types are explainable guesses, not verified identities.
No AI, network access, DNS, or vendor-only inference is used.

## Device type

An existing nonblank `deviceType` is preserved exactly. Otherwise collect candidates
from these sources:

| Evidence | Candidate |
|---|---|
| Exactly open `jetdirect` or `ipp` service, on any port | printer |
| Exactly open `rtsp` service, on any port | camera |
| Hostname token `router` or `gateway` | router |
| Hostname token `printer` | printer |
| Hostname token `camera` or `ipcam` | camera |
| Hostname token `phone` or `iphone` | phone |
| Hostname token `laptop`, `desktop`, `workstation`, or `pc` | computer |

Service names match exactly. Hostnames are lowercased with `Locale.ROOT` and split
at non-letter/non-digit boundaries, including dots, underscores, and hyphens.
Substring matches are not accepted: `smartphone`, `routerish`, and `pc2` do not match.
One distinct candidate wins; zero or conflicting candidates produce `unknown`.
RTSP can also be provided by a non-camera streaming server; the label is a guess.
Nothing in classification changes findings, including official UNKNOWN_DEVICE.

## Most dangerous device and first fix

Only devices with positive-point findings are candidates. Rank by:

1. Sum of positive finding points, descending, without per-device clamping.
2. Highest severity, descending (`high`, `medium`, `low`, then other/info).
3. Counts of high, medium, and low positive-point findings, descending, in that order.
4. IP ordering described below.
5. First-fix ordering, to make duplicate-IP inputs deterministic.

Choose an actual positive-point finding as the first fix: severity descending,
points descending, finding code alphabetically, port numerically (null first),
and protocol alphabetically (null last). Evidence ID and evidence text (null last)
break any remaining ties. No new finding code or security finding is created.
Severity comparisons are case-insensitive. Empty, safe and SSH-only scans have no
most-dangerous device. Selection never changes official network scoring.

## DNS-free IP ordering

Valid IPv4 literals precede valid IPv6 literals. Within each family compare the
unsigned numeric address value, ascending. Equivalent numeric representations use
their original text as a tie-break. IPv6 compression, embedded IPv4 tails, and zone
suffixes are supported. Zones are not resolved; they participate in the textual
tie-break. IPv4-mapped IPv6 remains in the IPv6 family.

Valid literals precede invalid/missing addresses. Invalid strings sort lexically;
null sorts last. Empty strings, hostname strings, bracketed addresses, IPv4 with
leading zeros, malformed literals, and malformed zones use this fallback. Missing
IPs are not invented; a selected device with a missing IP retains null in its summary.

## Integration and compatibility

- `DeviceClassifier.classify(Device)` preserves metadata, ports and findings.
- `RiskPrioritizer.select(List<Device>)` returns `Optional<MostDangerous>`.
- `RiskPrioritizer.firstFix(Device)` exposes the actual selected finding.
- `ScanEnricher.enrich(ScanResult)` classifies already analyzed devices and replaces
  the priority summary, preserving metadata and the supplied network score (even null).
  No candidate means `ScanResult.mostDangerous` is null. It does not run detection.
- `BatchAnalyzer` classifies after official rule evaluation. Its existing record
  components are unchanged; `Result.mostDangerous()` computes an optional summary.
- Device, Finding, MostDangerous and ScanResult contracts are unchanged. Existing
  `deviceType` values become populated; frontend/backend consumers can use the six
  labels above. CSV schemas, findings and scoring are unchanged.

The batch CLI continues to emit only the two official CSV files; it does not add a
B6 JSON report or UI. Backend callers must explicitly use ScanEnricher or the batch
summary method. Repository tests use synthetic data; real validation XML remains
necessary for official compatibility checks.
