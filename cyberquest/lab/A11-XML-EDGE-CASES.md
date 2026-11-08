# A11 — XML Edge Cases and Regression Captures

This document records how CyberQuest handles unusual but valid Nmap XML, and how it
rejects malformed or malicious input. It is the coverage record for A11; the executable
regression harness is [`scripts/a11-xml-edge-cases.sh`](../scripts/a11-xml-edge-cases.sh).

No detection rule, parser, API, ScopeGuard, DiffService, or existing fixture was
modified. The synthetic fixtures below are **not** real Nmap captures; each file says so
in an XML comment, and the table labels its source.

## How to run

```bash
# From cyberquest/ — real engine, two runs per fixture, no Docker/Nmap/network.
bash scripts/a11-xml-edge-cases.sh

# The project-wide gates:
./mvnw -q test
./mvnw -q -DskipTests package
CYBERQUEST_VALIDATION_DIR=/path/to/RSH2026_public_validation_set/public_validation_set \
  bash scripts/check.sh
```

The harness copies each fixture into a `mktemp` directory, runs
`com.cyberquest.engine.CyberQuestCli` twice, compares `findings.csv` and `scores.csv`
with the expectations below, and requires both runs to be byte-identical. The temporary
directory is deleted on exit.

## Coverage table

`Ports` lists the port entries present in the fixture; the engine evaluates only entries
whose state is exactly `open`.

| Fixture | Source | Scenario | Hosts | Ports (TCP/UDP) | Expected parser behavior | Actual engine findings | Status |
|---|---|---|---:|---|---|---|---|
| `lab/a11/a11-no-open-ports.xml` | Synthetic | Host with no open ports | 1 | 22/tcp closed, 80/tcp filtered, 53/udp closed | Valid; one device; no invented open ports | none; score **100** | PASS |
| `lab/scan_01.xml` | **Genuine** Nmap capture | Multiple hosts + TCP and UDP | 5 | TCP 21/22/80/2323/6379/1883; UDP 53/123/161/1900/5353 | Five devices in document order; ports and protocols preserved | 12 findings; score **0** (see below) | PASS |
| `lab/a11/a11-unknown-service.xml` | Synthetic | Unknown/missing service metadata | 1 | 9999/tcp open, 12345/tcp open, 1900/udp open\|filtered | No crash; no invented product/version; UDP `open\|filtered` is not `open` | `UNKNOWN_DEVICE` (low, 5); score **95** | PASS |
| `lab/a11/a11-host-down.xml` | Synthetic | Host down/unreachable | 1 | none (`extraports filtered`) | Status is not interpreted; device with zero ports; no fabricated services | none; score **100** | PASS |
| `lab/a11/a11-ipv6-only.xml` | Synthetic | IPv6 address entry | 1 | 22/tcp open | IPv6 accepted when no IPv4 address; IPv6 sorts after IPv4 | `UNKNOWN_DEVICE` (5), `SSH_OPEN` (0); score **95** | PASS |
| `lab/a11/a11-empty-scan.xml` | Synthetic | Empty/minimal valid scan | 0 | none | Zero devices; valid result | none; score **100** | PASS |
| `lab/a11/a11-special-characters.xml` | Synthetic | Escaped XML characters | 1 | 80/tcp open | `&lt;`, `&gt;`, `&amp;` unescaped as text; no crash | `HTTP_ADMIN_CLEARTEXT` (medium, 10); score **90** | PASS |

### `scan_01.xml` findings (genuine capture)

`UNKNOWN_DEVICE` for all five hosts, plus:

| IP | Port | Code |
|---|---:|---|
| `172.28.0.11` | 6379 | `DB_EXPOSED` |
| `172.28.0.13` | 80 | `HTTP_ADMIN_CLEARTEXT` |
| `172.28.0.14` | 22 | `SSH_OPEN` |
| `172.28.0.15` | 21 | `FTP_CLEARTEXT`, `OUTDATED_SERVICE` |
| `172.28.0.15` | 1900 | `UPNP_EXPOSED` |
| `172.28.0.15` | 2323 | `TELNET_OPEN` |

This verifies multi-host association (no finding from `.15` is attributed to another
host) and both protocols. The IPv6 fixture verifies the CSV/IP ordering path
(`IpOrder`), which orders IPv4 before IPv6.

## Security fixtures (existing test resources, reused)

These are intentionally invalid and are **not** modified. The engine reports a
per-file `ERROR` score, writes no finding rows, prints a parse-error diagnostic, and
exits `0` (batch semantics: one bad file does not stop the rest).

| Fixture | Source | Scenario | Expected behavior | Status |
|---|---|---|---|---|
| `app/src/test/resources/xml/broken.xml` | Synthetic test fixture | Truncated/malformed XML | `ERROR`, no findings, no exception | PASS |
| `app/src/test/resources/xml/wrong-root.xml` | Synthetic test fixture | Non-`nmaprun` root | `ERROR`, no findings | PASS |
| `app/src/test/resources/xml/xxe.xml` | Synthetic test fixture | Internal entity / external file reference | `ERROR` ("Only a bare `<!DOCTYPE nmaprun>` is permitted"); entity never resolved | PASS |

Malformed input fails safely: the CLI's per-file error path is used, and the A11
harness also fails if an `Exception`/`Stacktrace` line appears in the diagnostic.
External entity and DTD protections are additionally exercised by
`engine/src/test/java/com/cyberquest/engine/NmapXmlParserTest.java` and
`B7RobustnessTest.java` (which use a temporary local secret to prove it is never read).

## Reproducing the genuine capture

`lab/scan_01.xml` was produced with `scripts/scan-lab.sh` against the Docker laboratory.
Do **not** overwrite it; use a new name:

```bash
./scripts/lab-up.sh
./scripts/scan-lab.sh 172.28.0.11-15 scan_01-repro
```

The script refuses targets outside `127.0.0.0/8` and `172.28.0.0/24`, runs TCP top-1000
+ `http-title`, targeted TCP `1883,2323,6379`, and UDP `53,123,161,1900,5353`, then
merges and validates the XML. Small differences in UDP `open|filtered` states can occur
between runs; the A11 harness uses the committed capture for determinism.

No new Nmap scan was run for this verification. The synthetic fixtures are hand-written
and documented as such; they are not presented as genuine captures.

## Known behavior and limitations

- `<status state="down">` is **not** interpreted by the parser. A down host with an
  address still becomes a `Device`; with no `<port>` entries it has no open ports and
  therefore no findings. This is the current engine contract, not a fabricated result.
- Hosts without an IPv4 or IPv6 address are skipped. When both exist, IPv4 is preferred;
  secondary addresses are not preserved by the `Device` contract.
- Only `tcp` and `udp` port entries are parsed; other protocols are ignored.
- Only state exactly `open` is evaluated by detection rules. `open|filtered` and
  `filtered` do not trigger port findings.
- `UNKNOWN_DEVICE` requires missing vendor **and** hostname **and** at least one open
  port; it is not emitted for a host with no open ports.
- Service matching is exact. In `scan_01.xml`, the Mosquitto service name is
  `mosquitto version 1.6.15`, which does not equal the rule's `mqtt`/`mosquitto` token,
  so `MQTT_EXPOSED` is not emitted. This is an engine/catalog observation for Person B,
  not an A11 fixture defect.
- XML limits/security: 10 MiB maximum; only a bare `<!DOCTYPE nmaprun>`; external DTDs,
  parameter entities, and external general entities are rejected; XInclude is disabled.
- Synthetic fixtures live only in `lab/a11/` and are labelled in-file. They must not be
  cited as real Nmap output.

## Full-project regression

After A11, the project-wide gates were run from `cyberquest/`:

- `./mvnw -q test` — all tests pass.
- `./mvnw -q -DskipTests package` — succeeds.
- `bash scripts/check.sh` with `CYBERQUEST_VALIDATION_DIR` set — Maven tests, package,
  official Validation Set, and determinism pass; only the three pre-existing Gitleaks
  findings keep the security gate red.
- The official Validation Set files are read-only and unchanged.
