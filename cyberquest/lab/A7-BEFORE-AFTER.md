# A7 — Before/After Laboratory Demonstration

This is a reproducible, local-only demonstration of five resolved findings. It
uses the Docker laboratory and the real CyberQuest engine; no external network
is scanned.

## Captures

| File | Lab state | Engine score |
|---|---|---:|
| `lab/before.xml` | All vulnerable services running | **0** |
| `lab/after.xml` | Nginx admin page replaced; banner service stopped | **60** |

The existing captures `scan_01.xml`, `scan_02.xml`, and `scan_03.xml` are
preserved unchanged.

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

`UNKNOWN_DEVICE` (low) was also reported for the lab hosts. The score was **0**
because the accumulated finding points exceed 100.

## Remediation

The remediation is intentionally limited to A-owned laboratory configuration.
No detection rule, scoring rule, API contract, or ScopeGuard code is changed.

1. **Replace the nginx admin page** with a neutral status page:
   - `lab/nginx/status.html` has the title `CyberQuest Status`.
   - The nginx volume source is selected with `NGINX_INDEX_FILE`.
   - This resolves `HTTP_ADMIN_CLEARTEXT` on port 80.

2. **Disable the simulated banner service**:
   - `docker compose stop banners` stops Telnet 2323, FTP 21, and UPnP 1900.
   - This resolves `TELNET_OPEN`, `FTP_CLEARTEXT`, `OUTDATED_SERVICE`, and
     `UPNP_EXPOSED`.

Run:

```bash
./scripts/lab-remediate.sh
```

## After — real engine findings

Command, using exactly the same scan settings:

```bash
./scripts/scan-lab.sh 172.28.0.11-15 after
```

The engine reported only:

| IP | Port | Finding | Severity |
|---|---:|---|---|
| `172.28.0.11` | — | `UNKNOWN_DEVICE` | low |
| `172.28.0.11` | 6379 | `DB_EXPOSED` | high |
| `172.28.0.12` | — | `UNKNOWN_DEVICE` | low |
| `172.28.0.13` | — | `UNKNOWN_DEVICE` | low |
| `172.28.0.14` | — | `UNKNOWN_DEVICE` | low |
| `172.28.0.14` | 22 | `SSH_OPEN` | info |

The resolved findings are:

- `HTTP_ADMIN_CLEARTEXT`
- `TELNET_OPEN`
- `FTP_CLEARTEXT`
- `OUTDATED_SERVICE`
- `UPNP_EXPOSED`

Remaining findings are `DB_EXPOSED`, `SSH_OPEN`, and `UNKNOWN_DEVICE`.
The engine score increased from **0 to 60**.

## Reproduce the engine analysis

From `cyberquest/`:

```bash
# Build the engine classes if needed
./mvnw -q -DskipTests package

# Analyze before.xml
IN=$(mktemp -d); OUT=$(mktemp -d)
cp lab/before.xml "$IN/"
java -cp engine/target/classes com.cyberquest.engine.CyberQuestCli "$IN" "$OUT"
cat "$OUT/findings.csv" "$OUT/scores.csv"

# Analyze after.xml
IN=$(mktemp -d); OUT=$(mktemp -d)
cp lab/after.xml "$IN/"
java -cp engine/target/classes com.cyberquest.engine.CyberQuestCli "$IN" "$OUT"
cat "$OUT/findings.csv" "$OUT/scores.csv"
```

## Full reproduction

```bash
cd cyberquest
./mvnw -q -DskipTests package
./scripts/lab-up.sh

./scripts/scan-lab.sh 172.28.0.11-15 before
./scripts/lab-remediate.sh
./scripts/scan-lab.sh 172.28.0.11-15 after
./scripts/lab-restore.sh
```

`lab-restore.sh` returns the lab to the vulnerable before-state: the original
`Admin Login` page is restored and the banner service is started again.

## Notes and observed limitations

- Only the authorized Docker lab range `172.28.0.11-15` is scanned.
- Nmap’s UDP `open|filtered` states can vary between runs; the five resolved
  findings above are stable.
- The engine did **not** report `MQTT_EXPOSED` for the Mosquitto container:
  Nmap identifies the service as `mosquitto`, while the B-owned rule matches
  the service name `mqtt`. This is an engine/catalog observation, not a
  hardcoded or faked result. The A7 demonstration relies only on findings the
  engine actually reported.
- No Person B detection/scoring code and no Person C API/ScopeGuard code was
  modified for this demonstration.
