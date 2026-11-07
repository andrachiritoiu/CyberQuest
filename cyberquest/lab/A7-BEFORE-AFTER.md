# A7 — Before/After Laboratory Demonstration

This is a reproducible, local-only demonstration of five resolved findings. It
uses the Docker laboratory and the real CyberQuest engine; no external network
is scanned.

The remediation keeps the banners container **running at `172.28.0.15`**. Only
the vulnerable FTP, Telnet and UPnP listeners are disabled. A harmless HTTP
status listener on **8080/tcp** keeps the device detectable in the after scan.

## Captures

| File | Lab state | Engine score |
|---|---|---:|
| `lab/before.xml` | All vulnerable services running | **0** |
| `lab/after.xml` | Vulnerable listeners disabled; safe HTTP/8080 active | **55** |

The existing captures `scan_01.xml`, `scan_02.xml`, and `scan_03.xml` are
preserved unchanged. `lab/before.xml` is not modified by this demonstration.

## Before — real engine findings

Command:

```bash
./scripts/scan-lab.sh 172.28.0.11-15 before
```

The engine reported:

| IP | Port | Finding | Severity |
|---|---:|---|---|
| `172.28.0.11` | 6379 | `DB_EXPOSED` | high |
| `172.28.0.13` | 80 | `HTTP_ADMIN_CLEARTEXT` | medium |
| `172.28.0.14` | 22 | `SSH_OPEN` | info |
| `172.28.0.15` | 21 | `FTP_CLEARTEXT` | medium |
| `172.28.0.15` | 21 | `OUTDATED_SERVICE` | high |
| `172.28.0.15` | 1900 | `UPNP_EXPOSED` | medium |
| `172.28.0.15` | 2323 | `TELNET_OPEN` | high |

`UNKNOWN_DEVICE` (low) was also reported for all five lab hosts. The score was
**0** because the accumulated finding points exceed 100.

## Remediation

No detection rule, scoring rule, API contract, or ScopeGuard code is changed.

1. **Replace the nginx admin page** with the neutral `CyberQuest Status` page.
   This resolves `HTTP_ADMIN_CLEARTEXT` on port 80.

2. **Recreate the banners container with listener-level flags**:

   ```text
   BANNERS_FTP_ENABLED=0
   BANNERS_TELNET_ENABLED=0
   BANNERS_UPNP_ENABLED=0
   BANNERS_SAFE_HTTP_ENABLED=1
   BANNERS_SAFE_HTTP_PORT=8080
   ```

   - FTP/21, Telnet/2323 and UPnP/1900 stop listening.
   - A harmless HTTP status page listens on 8080/tcp inside the lab network.
   - The container stays **running** with static IP `172.28.0.15`.
   - No authentication, shell, credential, or real service is introduced.

Run:

```bash
./scripts/lab-remediate.sh
```

## After — real engine findings

Command, using exactly the same scan settings:

```bash
./scripts/scan-lab.sh 172.28.0.11-15 after
```

Both scans contain all five devices, including `172.28.0.15`.

The engine reported only:

| IP | Port | Finding | Severity |
|---|---:|---|---|
| `172.28.0.11` | 6379 | `DB_EXPOSED` | high |
| `172.28.0.14` | 22 | `SSH_OPEN` | info |
| `172.28.0.11`–`172.28.0.15` | — | `UNKNOWN_DEVICE` | low |

`172.28.0.15` remains online with `8080/tcp` open and the title
`CyberQuest Status`. Its `UNKNOWN_DEVICE` finding remains unchanged.

## Real comparison API result

The Spring Boot import and `GET /api/scans/{before}/compare/{after}` returned:

| Field | Value |
|---|---:|
| Devices before / after | **5 / 5** |
| `devices_gone` | **0** |
| `devices_new` | **0** |
| `findings_resolved` | **5** |
| `findings_unverified` | **0** |
| `findings_new` | **0** |
| Score before → after | **0 → 55** (`up`) |
| Ports closed | `172.28.0.15:21/tcp`, `1900/udp`, `2323/tcp` |
| Ports opened | `172.28.0.15:8080/tcp` |

Resolved findings:

- `HTTP_ADMIN_CLEARTEXT`
- `TELNET_OPEN`
- `FTP_CLEARTEXT`
- `OUTDATED_SERVICE`
- `UPNP_EXPOSED`

Because `172.28.0.15` is present in both scans, its removed findings are
classified as **resolved**, not unconfirmed.

## Reproduce the engine analysis

From `cyberquest/`:

```bash
./mvnw -q -DskipTests package

IN=$(mktemp -d); OUT=$(mktemp -d)
cp lab/after.xml "$IN/"
java -cp engine/target/classes com.cyberquest.engine.CyberQuestCli "$IN" "$OUT"
cat "$OUT/findings.csv" "$OUT/scores.csv"
```

## Reproduce via the real API

From `cyberquest/`:

```bash
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar &

curl -sS -X POST -H "X-CyberQuest-Confirm: 1" \
  -F "file=@lab/before.xml" http://127.0.0.1:8080/api/scans/import
curl -sS -X POST -H "X-CyberQuest-Confirm: 1" \
  -F "file=@lab/after.xml" http://127.0.0.1:8080/api/scans/import

# Use the returned scan ids:
curl -sS http://127.0.0.1:8080/api/scans/<before-id>/compare/<after-id>
```

## Full reproduction

```bash
cd cyberquest
./mvnw -q -DskipTests package
./scripts/lab-up.sh

# Keep the existing before capture; restore the vulnerable state first.
./scripts/lab-restore.sh

./scripts/lab-remediate.sh
./scripts/scan-lab.sh 172.28.0.11-15 after
```

`lab-restore.sh` returns the lab to the vulnerable before-state: the original
`Admin Login` page is restored, FTP/Telnet/UPnP listeners are enabled again, and
the safe HTTP listener is disabled.

## Notes

- Only the authorized Docker lab range `172.28.0.11-15` is scanned.
- Nmap’s UDP `open|filtered` states can vary between runs; the five resolved
  findings above are stable.
- The safe HTTP/8080 listener is only reachable on the Docker lab network; it is
  not published on the host and is not a real application.
- The engine did **not** report `MQTT_EXPOSED` for the Mosquitto container:
  Nmap identifies the service as `mosquitto`, while the B-owned rule matches
  `mqtt`. This is an engine/catalog observation, not a hardcoded or faked result.
- No Person B detection/scoring code and no Person C API/ScopeGuard code was
  modified for this demonstration.
