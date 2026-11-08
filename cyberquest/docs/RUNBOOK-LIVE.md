# CyberQuest Live Runbook

Owner: Person A (Ubuntu infrastructure, hotspot, Docker laboratory, Nmap, live scanning).
Audience: any teammate who must prepare the demo laptop, run an authorized live scan,
reproduce the Before/After demonstration, or fall back to offline XML import.

Windows operators: start with [RUN-WINDOWS.md](RUN-WINDOWS.md) and section 16.
The Ubuntu shell commands, Linux capabilities, and self-target examples below
apply to Ubuntu. On Windows, live SYN/UDP scanning needs Npcap, an administrator
terminal, and another authorized device on the phone's hotspot.

This runbook was checked against the repository on branch `ale`
(`1940543ee013bec54a42dde3f85fe905fb7d311f`) and against the real API. Commands that
need Docker, Wi-Fi, live Nmap, or package installation are marked **manual test**; they
were not executed while verifying this document.

---

## 0. Safety rules (read first)

- Use only the authorized CyberQuest laboratory and devices the team owns or has
  explicit written permission to scan.
- Never scan the venue network, public IPs, or a teammate's device without consent.
  `scripts/scan-lab.sh` refuses any target outside `127.0.0.0/8` and the dedicated lab
  subnet `172.28.0.0/24`.
- Publish lab ports only on `127.0.0.1` or the exact `RSH-devspark` hotspot IP.
  Never use `0.0.0.0`.
- Do not add real passwords, keys, or credentials to any lab service.
- Do not delete or modify unrelated Docker containers, volumes, or images.
- On Ubuntu, do not run the Spring Boot application as root. Nmap permissions are
  granted to the `nmap` binary, not to the JVM. For Windows administrator startup
  and consistent access to `data/pairing.key`, follow section 16.
- Do not bypass `ScopeGuard`: the live-scan API only scans the active hotspot subnet.
  Docker targets (`172.28.0.0/24`) are imported as XML captures, not scanned live.

A matching SSID is **necessary but not sufficient**: `ScopeGuard` also requires a
private RFC1918 target inside the active subnet, at most a `/24`, and an explicit
confirmation (`confirm: true` plus the `X-CyberQuest-Confirm: 1` header).

---

## 1. Quick path (demo day)

From `cyberquest/` on the Ubuntu laptop connected to `RSH-devspark`:

```bash
./mvnw -q -DskipTests package
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar
```

In a second terminal:

```bash
curl -sS http://127.0.0.1:8080/api/network/info | python3 -m json.tool   # is_team_hotspot: true
curl -sS -X POST http://127.0.0.1:8080/api/scans/live \
  -H 'Content-Type: application/json' -H 'X-CyberQuest-Confirm: 1' \
  -d '{"target":"<authorized-ip>","confirm":true}'
```

Use a single authorized IP, never the whole subnet by default. Details, polling, and
error handling are in section 7. The offline fallback (section 13) works without the
hotspot or Nmap.

---

## 2. Ubuntu prerequisites

Run these checks from `cyberquest/`. All are read-only.

```bash
java -version                     # must report openjdk 21
./mvnw -v                         # Maven 3.9.9, Java 21
nmap --version                    # 7.9x
docker --version
docker compose version
curl --version
nmcli --version
ip -V                             # iproute2
gitleaks version
node --version && npm --version   # only for frontend development/build
```

Expected on the verified laptop: OpenJDK 21, Maven Wrapper 3.9.9, Nmap 7.98,
Docker 29.x, Docker Compose v5.x, curl 8.x, NetworkManager 1.5x, iproute2 6.x,
Gitleaks 8.30.1, Node.js 26 / npm 11.

### 2.1 Nmap permissions for TCP SYN scanning

The live runner uses `nmap -sS` (TCP SYN) and `nmap -sU` (UDP). Both need raw-socket
capabilities. The verified laptop has them on the binary:

```bash
command -v nmap
getcap "$(command -v nmap)"
# expected: /usr/bin/nmap cap_net_bind_service,cap_net_admin,cap_net_raw=eip
```

If `cap_net_raw` is missing, run this **manual** fix with sudo (never run the Spring
Boot app as root):

```bash
sudo setcap cap_net_bind_service,cap_net_admin,cap_net_raw+eip "$(command -v nmap)"
getcap "$(command -v nmap)"
```

If the capabilities cannot be granted, live TCP SYN scanning will fail with
`NMAP_PERMISSION`; use the offline fallback (section 13).

### 2.2 Docker

Docker Engine and the Compose plugin are needed only for the laboratory. Check that
the current user can talk to the daemon:

```bash
docker info >/dev/null && echo "docker OK"
docker compose version
```

The first `lab-up.sh` pulls images (`redis:7`, `eclipse-mosquitto:1.6`,
`nginx:alpine`, `alpine:3.20`, `python:3.12-alpine`) so it needs network access unless
the images are already cached.

---

## 3. Authorized hotspot

### 3.1 Required network

| Item | Value |
|---|---|
| SSID | exactly `RSH-devspark` |
| Team name (`cyberquest.team-name`) | `devspark` |
| Expected SSID | `RSH-devspark` |
| Example Ubuntu address | `172.20.10.4/28` |
| Example subnet | `172.20.10.0/28` |
| Example gateway | `172.20.10.1` |
| Example interface | `wlp2s0` |

The addresses are examples from a successful test, not permanent values. Detect the
current values every time (section 3.4).

### 3.2 Configure the iPhone hotspot (manual)

The iPhone Personal Hotspot SSID is the iPhone's device name.

1. On the iPhone: **Settings → General → About → Name**, set the name to
   `RSH-devspark` (no trailing space, exact spelling).
2. **Settings → Personal Hotspot → Allow Others to Join**, set a password.
3. Keep the iPhone on the same table as the Ubuntu laptop; enable
   **Maximize Compatibility** if the laptop cannot see the 5 GHz network.
4. On Ubuntu, connect through the network menu or:

```bash
nmcli device wifi list
nmcli device wifi connect "RSH-devspark" password '<hotspot-password>' ifname wlp2s0
```

Alternative when no iPhone is available: create the hotspot on Ubuntu with the
committed script (**manual**, it disconnects `wlp2s0` from its current network):

```bash
./scripts/hotspot.sh wlp2s0
```

The script refuses any SSID other than `RSH-<team>` and prints the new IP and the
exact `lab-up.sh` command.

### 3.3 Verify the exact SSID

```bash
nmcli -t -f IN-USE,SSID,DEVICE dev wifi | grep '^\*'
# expected, for example: *:RSH-devspark:wlp2s0
```

If your `nmcli` reports `yes` instead of `*` for the in-use column:

```bash
nmcli -t -f ACTIVE,SSID,DEVICE dev wifi | grep '^yes'
```

Detect trailing spaces and invisible characters (a trailing space makes
`is_team_hotspot` false):

```bash
nmcli -t -f IN-USE,SSID,DEVICE dev wifi | sed -n 'l'
# a correct line ends immediately with $ ; a trailing space shows as " $"
```

Or print the value between brackets:

```bash
ssid=$(nmcli -t -f IN-USE,SSID,DEVICE dev wifi | awk -F: '$1=="*"{print $2; exit}')
printf '[%s]\n' "$ssid"
# expected: [RSH-devspark]
```

`nmcli -t` escapes colons inside an SSID as `\:`; for an SSID containing a colon,
prefer the bracketed `printf` check and compare exactly.

Other SSIDs must be rejected. `RSH-12`, `RSH-2026`, `rsh-devspark`, and
`RSH-devspark ` (trailing space) are **not** the team hotspot.

### 3.4 Detect the active interface, IP, subnet, and gateway

```bash
# Interfaces and addresses
ip -brief addr

# Active Wi-Fi interface and connection state
nmcli -t -f DEVICE,TYPE,STATE device status | grep ':wifi:connected'

# IPv4 address and prefix length
ip -4 addr show dev wlp2s0

# Default gateway and interface
ip -4 route show default
```

Example output on the verified laptop:

```text
2: wlp2s0: <BROADCAST,MULTICAST,UP,LOWER_UP> ...
    inet 172.20.10.4/28 brd 172.20.10.15 scope global dynamic wlp2s0
default via 172.20.10.1 dev wlp2s0 proto dhcp src 172.20.10.4 metric 600
```

The subnet is the network containing the `inet` address at the given prefix
(`172.20.10.4/28` → `172.20.10.0/28`). Confirm it with
`GET /api/network/info` in section 5; that value is what `ScopeGuard` enforces.

---

## 4. Build and start Spring Boot

Run from `cyberquest/` so that `content/`, `data/`, and `data/live-scans/` resolve as
documented. Starting from another directory changes the SQLite path and the XML
output directory.

```bash
./mvnw -q test                      # full suite, no real nmap
./mvnw -q -DskipTests package       # builds app/target/cyberquest.jar
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar
```

`./mvnw -q -DskipTests install` is also valid and produces the same jar. The JAR path
is `app/target/cyberquest.jar`.

The application **must** run with `-Dfile.encoding=UTF-8`
(`spring.mandatory-file-encoding=UTF-8`); it refuses to start otherwise.

### 4.1 Network adapter configuration

`app/src/main/resources/application.properties` sets:

```properties
cyberquest.network.adapter=auto
cyberquest.team-name=devspark
server.address=127.0.0.1
server.port=8080
```

`auto` selects `LinuxNetworkAdapter` on Ubuntu (`ip -j` + `nmcli`), so **no explicit
property is required** for the demo. For debugging only, force it:

```bash
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar --cyberquest.network.adapter=linux
```

`mock` is for tests only and must never be used for the demo — it would fake
`RSH-devspark` and bypass the real network check.

### 4.2 Confirm localhost-only binding

```bash
ss -ltnp | grep ':8080'
# expected: LISTEN ... 127.0.0.1:8080 ... users:(("java",pid=...))
```

If the output shows `0.0.0.0:8080` or `[::]:8080`, stop the process immediately and
check that `server.address=127.0.0.1` was not overridden.

### 4.3 Stop cleanly and avoid duplicate instances

```bash
# Is anything already running?
ss -ltnp | grep ':8080' || echo "port 8080 free"
pgrep -af 'cyberquest.jar' || true

# Stop the single instance (SIGTERM, graceful shutdown)
pid=$(ss -ltnp | grep ':8080' | grep -oP 'pid=\K[0-9]+' | head -1)
[ -n "$pid" ] && kill "$pid"
for i in $(seq 1 30); do ss -ltn | grep -q ':8080' || break; sleep 1; done
ss -ltn | grep ':8080' || echo "port 8080 released"
```

Do not start the JAR and `spring-boot:run` at the same time: the second instance will
fail to bind. If port 8080 is occupied, identify and stop the old process instead of
starting another.

### 4.4 Optional: Vite development and demo data

The `dev` profile seeds two demo scans **only when history is empty**, and allows the
Vite dev server origins:

```bash
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar --spring.profiles.active=dev
```

For hot-reload frontend development:

```bash
# terminal 1: backend with the dev profile
./mvnw -pl app spring-boot:run -Dspring-boot.run.profiles=dev

# terminal 2: Vite on http://localhost:5173 (proxies /api to 127.0.0.1:8080)
cd frontend && npm ci && npm run dev
```

### 4.5 Optional: verify without touching the demo history

Imports and live scans write to `./data/cyberquest.db`. To verify against a throwaway
database, override the Spring datasource (real property, verified in A7):

```bash
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar \
  --spring.datasource.url='jdbc:sqlite:/tmp/cyberquest-verify.db?foreign_keys=on&journal_mode=WAL&busy_timeout=5000'
```

The application creates the parent directory and schema automatically.

---

## 5. Verify the NetworkAdapter API

```bash
curl -sS http://127.0.0.1:8080/api/network/info | python3 -m json.tool
```

Example response (values from the verified Ubuntu laptop; they change per network):

```json
{
  "interface_name": "wlp2s0",
  "local_ip": "172.20.10.4",
  "subnet": "172.20.10.0/28",
  "gateway": "172.20.10.1",
  "ssid": "RSH-devspark",
  "expected_ssid": "RSH-devspark",
  "is_team_hotspot": true
}
```

| Field | Meaning |
|---|---|
| `interface_name` | Active default-route interface (`wlp2s0` on the verified laptop) |
| `local_ip` | IPv4 address on that interface |
| `subnet` | Network CIDR computed from the address and prefix |
| `gateway` | Default gateway |
| `ssid` | Active Wi-Fi SSID from `nmcli` (may be `null`) |
| `expected_ssid` | `RSH-` + `cyberquest.team-name` (`RSH-devspark`) |
| `is_team_hotspot` | Exact, case-sensitive, no-trim match of `ssid` to `expected_ssid` |

`is_team_hotspot: true` is required, not sufficient: the target must also be private,
inside `subnet`, at most `/24`, and confirmed.

### 5.1 Troubleshooting network detection

| Symptom | Check / action |
|---|---|
| `ssid` is wrong or `is_team_hotspot: false` | Connect to the exact `RSH-devspark`; check section 3.3 |
| SSID has a trailing space | Rename the hotspot to exactly `RSH-devspark`; `printf '[%s]'` shows it |
| `ssid` is `null` | Wi-Fi is not managed by NetworkManager, or `nmcli` is missing; check `nmcli device status` |
| Wrong `interface_name` | `ip -4 route show default`; the adapter ignores `lo`, `docker*`, `br-*`, `veth*`, `virbr*`, `tun*`, `tap*`, `p2p-*` |
| `gateway` is `null` | No default route; reconnect the hotspot |
| All fields are `null` | Unknown OS or adapter misconfigured; do not use `mock` for the demo |
| `expected_ssid` is not `RSH-devspark` | Check `cyberquest.team-name` in `application.properties`; invalid names stop the app at startup |

---

## 6. Verify ScopeGuard offline

`GuardCheckCommand` performs the same pure `ScopeGuard.check(...)` call as the live
scan, but **offline**: no `nmap`, no network reads, no scan records. The network
context comes from arguments.

Build the engine classes first (`./mvnw -q -DskipTests package`). Then run from
`cyberquest/`; the classpath is `engine/target/classes`.

Run each command separately and read the first output line:

```bash
# 1. Public IP -> DENIED PUBLIC_IP (exit code 2)
java -cp engine/target/classes ro.cyberquest.engine.guard.GuardCheckCommand \
  8.8.8.8 --subnet 172.20.10.0/28 --ssid RSH-devspark --confirm

# 2. Private but out of scope -> DENIED OUT_OF_SCOPE (exit 2)
java -cp engine/target/classes ro.cyberquest.engine.guard.GuardCheckCommand \
  192.168.50.10 --subnet 172.20.10.0/28 --ssid RSH-devspark --confirm

# 3. In scope but no confirmation -> DENIED CONFIRM_REQUIRED (exit 2)
java -cp engine/target/classes ro.cyberquest.engine.guard.GuardCheckCommand \
  172.20.10.4 --subnet 172.20.10.0/28 --ssid RSH-devspark

# 4. Wrong hotspot SSID -> DENIED NOT_TEAM_HOTSPOT (exit 2)
java -cp engine/target/classes ro.cyberquest.engine.guard.GuardCheckCommand \
  172.20.10.4 --subnet 172.20.10.0/28 --ssid RSH-12 --confirm

# 5. Authorized in-scope target -> ALLOWED OK (exit 0)
java -cp engine/target/classes ro.cyberquest.engine.guard.GuardCheckCommand \
  172.20.10.4 --subnet 172.20.10.0/28 --ssid RSH-devspark --confirm
```

Important:

- The **first argument is the target**. Never write `guard-check` before it.
- `--team` changes the expected SSID; the default is `devspark`
  (`--team altechipa` expects `RSH-altechipa`).
- `--allow <cidr>` adds an explicit allowlist entry; the demo does not need it.
- Exit codes: `0` allowed, `2` denied, `1` usage error.
- These checks are **authorization only**. They do not start Nmap and do not prove that
  a scan will succeed. Substitute the subnet detected in section 3.4; the examples
  above use the verified `172.20.10.0/28`.

The same five cases are asserted by
`engine/src/test/java/ro/cyberquest/engine/guard/GuardCheckCommandTest.java`.

---

## 7. Authorized live scan

### 7.1 Identify an authorized target

Use a **single IP** for the first test. The team must own the device or have explicit
permission to scan it.

On the Ubuntu laptop:

```bash
ip -4 addr show                 # the laptop's own address is always authorized
ip neigh show dev wlp2s0        # devices already seen on the hotspot (ARP)
```

The laptop's own hotspot address (for example `172.20.10.4`) is the safest first
target. Do not scan a phone, tablet, or unknown neighbor without the owner's consent.
Do not scan the whole subnet by default; a `/28` includes devices you may not own.

### 7.2 Submit the request

```bash
TARGET=172.20.10.4              # example only; replace with the authorized IP
curl -sS -D - -X POST http://127.0.0.1:8080/api/scans/live \
  -H 'Content-Type: application/json' \
  -H 'X-CyberQuest-Confirm: 1' \
  -d "{\"target\":\"$TARGET\",\"confirm\":true}"
```

Expected: **HTTP 202** and a body like:

```json
{ "scan_id": 3, "status": "running", "target": "172.20.10.4/32" }
```

`target` is normalized to `/32` for a single address. The header is required by the
localhost filter; `confirm: true` is required by `ScopeGuard`. Omitting either is
rejected before any scan row is created.

Extract the id in a script:

```bash
SCAN_ID=$(curl -sS -X POST http://127.0.0.1:8080/api/scans/live \
  -H 'Content-Type: application/json' -H 'X-CyberQuest-Confirm: 1' \
  -d "{\"target\":\"$TARGET\",\"confirm\":true}" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["scan_id"])')
echo "$SCAN_ID"
```

Only one live scan runs at a time; a second request returns
`409 SCAN_IN_PROGRESS`.

### 7.3 Poll until the scan finishes

```bash
while :; do
  status=$(curl -sS "http://127.0.0.1:8080/api/scans/$SCAN_ID" \
    | python3 -c 'import sys,json; print(json.load(sys.stdin)["status"])')
  echo "$(date -u +%H:%M:%S) $status"
  [ "$status" = "running" ] || break
  sleep 4
done
```

| Status | Meaning |
|---|---|
| `running` | Nmap is running; `devices`/`findings` are empty and `network_score` is `null` |
| `done` | XML parsed, rules scored, SQLite written, trace and notifications recorded |
| `failed` | Scan did not complete; `GET /api/scans/{id}` has a non-null `error` code |

A `done` scan may legitimately have zero findings. Typical durations: a single host is
tens of seconds; a full `/24` can take several minutes.

### 7.4 Inspect history, detail, and trace

```bash
curl -sS http://127.0.0.1:8080/api/scans | python3 -m json.tool
curl -sS "http://127.0.0.1:8080/api/scans/$SCAN_ID" | python3 -m json.tool
curl -sS "http://127.0.0.1:8080/api/scans/$SCAN_ID/trace" | python3 -m json.tool
```

- `GET /api/scans` returns the newest first with `source` (`import` | `live`) and
  `status`.
- `GET /api/scans/{id}` returns devices, open ports, findings, `network_score`,
  `most_dangerous`, `first_fix_code`, and the `error` code.
- `GET /api/scans/{id}/trace` shows the six steps (`start`, `xml_read`, `rules`,
  `score`, `history_compared`, `report`). For live scans,
  `steps[0].detail.target` is the normalized target.

### 7.5 Locate the XML and verify SQLite persistence

Nmap XML from live scans is written to `data/live-scans/` (property
`cyberquest.nmap.output-dir`, default `data/live-scans`):

```bash
ls -lt data/live-scans | head
# live-<UTC timestamp>-<uuid>.xml
```

Quick XML sanity check without extra packages:

```bash
f=$(ls -t data/live-scans/*.xml | head -1)
python3 - "$f" <<'PY'
import sys, xml.etree.ElementTree as ET
root = ET.parse(sys.argv[1]).getroot()
print("root:", root.tag, "hosts:", len(root.findall("host")))
PY
```

Verify the SQLite row (read-only; stop the backend if the file is locked):

```bash
python3 - <<'PY'
import sqlite3
con = sqlite3.connect("file:data/cyberquest.db?mode=ro", uri=True)
for row in con.execute(
        "SELECT id, status, source, network_score, file FROM scans ORDER BY id DESC LIMIT 5"):
    print(row)
PY
```

Persistence across restart (safe; does not delete anything): stop the backend
(section 4.3), start it again, then `GET /api/scans/{id}`. The scan must still be
`done` with the same devices and findings.

### 7.6 What the runner actually executes

From `app/src/main/java/ro/cyberquest/app/scan/ProcessNmapRunner.java`:

```text
Discovery (optional, ARP only, no ports):
     nmap -sn -PR -n --max-retries 4 --initial-rtt-timeout 500ms --max-rtt-timeout 2000ms \
          --max-rate 90 -oX <tmp>/discovery.xml <target>
     enabled: cyberquest.live.discovery-enabled (default true; false = previous behaviour)
     timeout: cyberquest.live.discovery-timeout-seconds (default 60 s)

TCP: nmap -sS -n -sV --version-light --top-ports 1000 --script http-title \
           --max-rate 100 --max-retries 2 -oX <tmp>/tcp.xml <target>
     timeout: cyberquest.nmap.tcp-timeout-seconds (default 360 s)
     --version-light: cyberquest.nmap.tcp-version-light (default true; false = full intensity)

UDP: nmap -sU -n -sV --version-light -p U:53,123,161,1900,5353 \
           --max-rate 100 --max-retries 1 -oX <tmp>/udp.xml <target>
     timeout: cyberquest.nmap.udp-timeout-seconds (default 180 s)

Supplementary (only when needed): the same TCP or UDP command plus -Pn, run only on the
     discovered addresses that this pass did not report (each one re-checked by ScopeGuard).
```

The XML reports are merged (union of hosts by IP, hosts sorted numerically by IPv4), parsed and
validated before the scan is stored. The binary is `cyberquest.nmap.binary` (default `nmap`).

**Why discovery:** on the phone hotspot a device whose Wi-Fi is in power saving (phone with the screen
off, laptop idle or asleep) often answers ARP too late, so the TCP and UDP passes treat it as down and it
is missing from the result. In nine measured `/28` scans, a second laptop was missing 3 times and a second
phone 7 times, while the code kept every host Nmap reported. The discovery pass waits longer for ARP
answers; a host it finds but a pass missed is scanned again with `-Pn`, and the discovery report keeps the
host (with its ARP MAC) even if that extra pass fails. If discovery fails or times out, the scan continues
exactly as before; the warning appears in the app log and in `GET /api/scans/{id}/trace`
(`steps[0].detail.discovery`: `status`, `hosts_found`, `hosts_added`, `warnings`; counts only, no
addresses). Logs never contain addresses or MACs for this stage.

**Time (NFR-07: a /24 live scan under 5 minutes).** Discovery sends at most 5 ARP requests per address
at 90 packets/s: about 14 s for a `/24` in the worst case (254 × 5 / 90) plus up to 2 s of final waiting,
and about 1 s for a `/28`. The TCP and UDP passes are unchanged, so their time depends on the number of
live hosts and their services (a measured `/28` with 3 hosts took about 4 minutes before
`--version-light`). A supplementary pass runs only for hosts the passes missed; budget roughly 30–60 s
per such host (1000 TCP probes at 100 packets/s with retries). These are estimates, not measurements of a
`/24`: measure one on the hotspot before relying on the 5-minute limit.

**Before a live scan, wake the devices.** A device that is fully asleep answers nothing, not even the
patient discovery pass, and can still be missing. Right before the scan, keep the screens of the target
phones on, then check from the scanning laptop (PowerShell, adjust the subnet):

```powershell
1..14 | ForEach-Object { Test-Connection "172.20.10.$_" -Count 2 -Quiet | Out-Null }
Get-NetNeighbor -IPAddress 172.20.10.* | Where-Object State -in 'Reachable','Stale' |
    Format-Table IPAddress, State
```

Start the scan only when every expected device is listed. For a before/after demo, keep the same devices
awake in both scans; otherwise the comparison shows a "gone" device whose findings are unverified, not
resolved.

`--version-light` on the TCP pass was added on the Windows laptop: in a measured `/28` hotspot scan
(4 min 06 s in total) the TCP pass on the phone and on a Linux host took about 3 minutes, most likely
in version probes against ports that never answer (for example the iPhone's `tcpwrapped` ports). Common banners (OpenSSH, vsftpd, Apache httpd) are still
identified; if a version is missing for `OUTDATED_SERVICE`, rescan with
`--cyberquest.nmap.tcp-version-light=false`.

### 7.7 Expected error codes

| HTTP | `error_code` | Meaning |
|---:|---|---|
| 400 | `INVALID_TARGET` | Not a literal IPv4 address/CIDR |
| 400 | `IPV6_NOT_SUPPORTED` | IPv6 target |
| 400 | `TOO_LARGE` | Prefix smaller than `/24` |
| 400 | `CONFIRM_REQUIRED` | Body `confirm` is false or missing |
| 403 | `PUBLIC_IP` | Not an RFC1918 private address |
| 403 | `RESERVED_IP` | Loopback, link-local, multicast, `0.0.0.0/8`, broadcast |
| 403 | `OUT_OF_SCOPE` | Outside the active subnet (or allowlist) |
| 403 | `NOT_TEAM_HOTSPOT` | Active SSID is not exactly `RSH-devspark` |
| 403 | `CONFIRM_HEADER_REQUIRED` | Missing `X-CyberQuest-Confirm: 1` (localhost filter) |
| 403 | `FORBIDDEN_HOST` / `FORBIDDEN_ORIGIN` | Host/Origin is not localhost |
| 404 | `NOT_FOUND` | Unknown scan id |
| 409 | `SCAN_IN_PROGRESS` | Another live scan is already running |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

A guard refusal creates **no** scan row and starts **no** Nmap process. A scan that
starts and later fails is stored as `failed` with one of `NMAP_NOT_FOUND`,
`NMAP_PERMISSION`, `NMAP_FAILED`, `PARSE_ERROR`, a guard code
(e.g. `NOT_TEAM_HOTSPOT` if the network changed mid-scan),
`INTERRUPTED` (application stopped), or `INTERNAL_ERROR`.

---

## 8. Docker laboratory

The lab simulates five vulnerable devices on an isolated bridge network. It is used to
produce deterministic Nmap captures; it is not reachable from the hotspot unless that
is explicitly enabled.

### 8.1 Topology

| Service | Container | Lab IP | Inside port | Loopback publish | Expected finding |
|---|---|---|---|---|---|
| Redis 7 | `cyberquest-redis` | `172.28.0.11` | 6379/tcp | `127.0.0.1:6379` | `DB_EXPOSED` |
| Mosquitto 1.6 | `cyberquest-mqtt` | `172.28.0.12` | 1883/tcp | `127.0.0.1:1883` | see note below |
| Nginx ("Admin Login") | `cyberquest-nginx` | `172.28.0.13` | 80/tcp | `127.0.0.1:8081` | `HTTP_ADMIN_CLEARTEXT` |
| OpenSSH (locked account) | `cyberquest-ssh` | `172.28.0.14` | 22/tcp | `127.0.0.1:2222` | `SSH_OPEN` |
| Telnet banner | `cyberquest-banners` | `172.28.0.15` | 2323/tcp | `127.0.0.1:2323` | `TELNET_OPEN` |
| FTP banner (vsFTPd 2.3.4) | `cyberquest-banners` | `172.28.0.15` | 21/tcp | `127.0.0.1:21` | `FTP_CLEARTEXT`, `OUTDATED_SERVICE` |
| UPnP/SSDP responder | `cyberquest-banners` | `172.28.0.15` | 1900/udp | `127.0.0.1:1900/udp` | `UPNP_EXPOSED` |

Note: the live engine currently reports the Mosquitto service as `mosquitto`, while the
B-owned rule matches `mqtt`; `MQTT_EXPOSED` is therefore not emitted for this container.
This is an engine/catalog observation, not a runbook step.

### 8.2 Start and check the lab

```bash
./scripts/lab-up.sh
( cd lab && docker compose ps )
```

Confirm fixed IPs and running state:

```bash
docker inspect -f '{{.Name}} {{.State.Running}} {{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' \
  cyberquest-redis cyberquest-mqtt cyberquest-nginx cyberquest-ssh cyberquest-banners
```

Manual health checks on loopback:

```bash
curl -s http://127.0.0.1:8081/ | grep -i '<title>'   # Admin Login (vulnerable state)
nc -w2 127.0.0.1 21                                  # 220 (vsFTPd 2.3.4)
nc -w2 127.0.0.1 2323                                # telnet negotiation + login banner
```

If the lab is not healthy:

```bash
( cd lab && docker compose logs --tail=50 )
```

### 8.3 Binding and isolation

Default publishing is `127.0.0.1`. To publish on the team hotspot (**manual test**),
the script requires the exact SSID and explicit confirmation:

```bash
LAB_BIND_IP=<hotspot-ip> CYBERQUEST_LAB_CONFIRM=1 ./scripts/lab-up.sh
```

`lab-up.sh` refuses `0.0.0.0`, `::`, public addresses, a non-`RSH-devspark` SSID, and a
missing `CYBERQUEST_LAB_CONFIRM=1`. Never edit the Compose file to bypass these checks.

The Docker subnet (`172.28.0.0/24`) is **separate** from the hotspot subnet
(for example `172.20.10.0/28`). `ScopeGuard` only authorizes the active hotspot
subnet, so the live API cannot scan Docker targets. Do not weaken or bypass
`ScopeGuard`; use XML import instead (sections 9 and 13).

### 8.4 Generate captures

```bash
./scripts/scan-lab.sh 172.28.0.11-15 <name>
# writes lab/<name>.xml
```

`<name>` may contain letters, digits, `.`, `_`, `-`. The script:

1. refuses any target outside `127.0.0.0/8` and `172.28.0.0/24`;
2. checks that `nmap` has `cap_net_raw` (UDP needs it);
3. runs TCP top-1000 + `http-title`, targeted TCP `1883,2323,6379`, and UDP
   `53,123,161,1900,5353`, all with `--max-rate 100`;
4. merges the passes with `lab/merge_nmap_xml.py` and validates the merged document.

The historical A4 fixtures are already committed as `lab/scan_01.xml`,
`lab/scan_02.xml`, `lab/scan_03.xml`. Do not overwrite them; use a new name.

### 8.5 Stop the lab

```bash
./scripts/lab-down.sh          # only the cyberquest-lab Compose project
( cd lab && docker compose down )
```

The script does not remove unrelated containers, images, or volumes.

---

## 9. Before/After demonstration (A7 + C5)

This demonstrates real remediation: the banners device stays online while its
vulnerable listeners are disabled.

### 9.1 Fast verification with the committed captures (no Docker)

This is the verified path. It does not require the lab to be running and does not
overwrite any capture.

```bash
# Backend running (section 4), from cyberquest/
BEFORE_ID=$(curl -sS -X POST http://127.0.0.1:8080/api/scans/import \
  -H 'X-CyberQuest-Confirm: 1' -F "file=@lab/before.xml" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["scan_id"])')
AFTER_ID=$(curl -sS -X POST http://127.0.0.1:8080/api/scans/import \
  -H 'X-CyberQuest-Confirm: 1' -F "file=@lab/after.xml" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["scan_id"])')
echo "before=$BEFORE_ID after=$AFTER_ID"

curl -sS "http://127.0.0.1:8080/api/scans/$BEFORE_ID/compare/$AFTER_ID" | python3 -m json.tool
```

Import returns **HTTP 201** with the full scan record. The comparison endpoint uses
`before = id` and `after = other`; reversing them reverses the result.

Verified expected values:

| Field | Value |
|---|---|
| `score_before` → `score_after` | **0 → 55** (`score_delta: 55`, `score_trend: "up"`) |
| `findings_resolved` | **5** |
| `findings_unverified` | **0** |
| `findings_new` | **0** |
| `devices_new` / `devices_gone` | **0 / 0** |
| `ports_closed` | `172.28.0.15:21/tcp`, `1900/udp`, `2323/tcp` |
| `ports_opened` | `172.28.0.15:8080/tcp` |

Resolved codes: `HTTP_ADMIN_CLEARTEXT`, `FTP_CLEARTEXT`, `OUTDATED_SERVICE`,
`UPNP_EXPOSED`, `TELNET_OPEN`. `172.28.0.15` is present and `up` in both captures, so
its removed findings are **resolved**, not `findings_unverified`.

`devices_possible_change` may list `172.28.0.13` and `172.28.0.15`: recreating a
container changes its MAC, and diff reports that as a possible change rather than
assuming it is the same device. This is expected and does not affect the result.

### 9.2 Full runtime reproduction (manual test)

Use unique capture names so the committed `lab/before.xml` and `lab/after.xml` are not
overwritten.

```bash
./scripts/lab-up.sh
./scripts/lab-restore.sh                  # vulnerable state: Admin Login + FTP/Telnet/UPnP

./scripts/scan-lab.sh 172.28.0.11-15 before-run
./scripts/lab-remediate.sh                # listener-level remediation; container stays up

# Confirm the banners device is still online at the fixed IP
docker inspect -f '{{.State.Running}} {{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' cyberquest-banners
# expected: true 172.28.0.15
curl -fsS http://172.28.0.15:8080/ | grep -i 'CyberQuest Status'

./scripts/scan-lab.sh 172.28.0.11-15 after-run
```

Then import `lab/before-run.xml` and `lab/after-run.xml` and compare exactly as in
section 9.1. Regenerated captures can differ in UDP `open|filtered` states, but the
five resolved findings are stable. Use the committed captures when a deterministic
demo is required.

Finally, restore the lab:

```bash
./scripts/lab-restore.sh
./scripts/lab-down.sh        # optional: stop the lab
```

### 9.3 Why a disappeared device is not "remediated"

If a container is stopped, it vanishes from the after-scan. `DiffService` deliberately
does **not** call its findings resolved: it reports them under `findings_unverified`
("we cannot verify the fix; the device may simply be off"). The previous A7 defect
stopped the whole `cyberquest-banners` container, producing unconfirmed findings. The
corrected `lab-remediate.sh` keeps the container running at `172.28.0.15` and disables
only the FTP/21, Telnet/2323, and UPnP/1900 listeners, while a harmless HTTP status
page on 8080 keeps the device detectable. Never fix a finding by turning the device off.

---

## 10. Security controls and Gitleaks

### 10.1 Controls implemented

| Control | Behavior |
|---|---|
| Private targets only | Public and reserved addresses are refused (`PUBLIC_IP`, `RESERVED_IP`) |
| Scope | Target must be inside the active subnet; max `/24` (`OUT_OF_SCOPE`, `TOO_LARGE`) |
| Team hotspot | SSID must equal `RSH-` + `cyberquest.team-name` exactly (`NOT_TEAM_HOTSPOT`) |
| Explicit confirmation | `confirm: true` in the body (`CONFIRM_REQUIRED`) |
| Anti-CSRF header | Every mutating `/api/**` request needs `X-CyberQuest-Confirm: 1` (`CONFIRM_HEADER_REQUIRED`) |
| Localhost only | `server.address=127.0.0.1`; `Host` must be `localhost`/`127.0.0.1` (`FORBIDDEN_HOST`) |
| Origin | Same-origin only, plus configured dev origins (`FORBIDDEN_ORIGIN`) |
| Malicious XML | Only `<nmaprun>`; only a bare `<!DOCTYPE nmaprun>`; DTDs are not loaded; external general/parameter entities disabled; 10 MiB limit (`PARSE_ERROR`/`FILE_TOO_LARGE`) |
| Untrusted content | Service banners, hostnames, titles, and XML excerpts are displayed as text only (no `dangerouslySetInnerHTML`); lab banner handlers never execute commands or accept credentials |
| MAC privacy | Stored MACs are masked to `AA:BB:CC:xx:xx:xx` |

One live scan runs at a time, and scan rows are written only after `ScopeGuard` allows
the target; a refusal creates no row and starts no process.

### 10.2 Gitleaks

Run from `cyberquest/` before a merge or upload:

```bash
gitleaks dir . --config .gitleaks.toml
gitleaks git --config .gitleaks.toml
```

The configuration extends the default rules and intentionally has no path-wide
allowlists.

**Known outstanding issue:** the latest A6 + C8 verification reported two
`generic-api-key` findings in
`agent/src/test/java/ro/cyberquest/agent/AgentTest.java` (lines 24 and 31). Both are
the same synthetic test token, not a real credential. Do not modify that file, and do
not suppress, ignore, or weaken Gitleaks. Until the responsible developer resolves it,
`gitleaks` exits non-zero; record it as a known issue rather than treating it as an A9
regression.

---

## 11. Troubleshooting

| Symptom | Likely cause | Safe corrective action |
|---|---|---|
| SSID has a trailing space | Hotspot/device name includes a space | Rename to exactly `RSH-devspark`; verify with `printf '[%s]'`; reconnect |
| `is_team_hotspot: false` | Wrong SSID, trailing space, wrong team name, or mock adapter | Check section 3.3 and `cyberquest.team-name=devspark`; never use `adapter=mock` for the demo |
| Port 8080 already occupied | An old backend instance is running | `ss -ltnp \| grep ':8080'`, then `kill <pid>`; do not start a second instance |
| Java version mismatch | `java`/`JAVA_HOME` is not JDK 21 | `java -version`, `./mvnw -v`; point `JAVA_HOME` at JDK 21 |
| Maven compilation failure | Wrong JDK, corrupt cache, or first-run network failure | Re-run `./mvnw -q test`; first run needs network for the wrapper/dependencies; do not edit shared code |
| Missing Nmap | `nmap` not installed | Install Nmap (manual; `sudo apt-get install nmap`); `nmap --version` |
| Missing Nmap privileges | No `cap_net_raw` for `-sS`/`-sU` | `getcap "$(command -v nmap)"`; grant capabilities (section 2.1); never run Spring as root |
| `PUBLIC_IP` | Target is not RFC1918 private | Use an authorized private address from the hotspot |
| `OUT_OF_SCOPE` | Target is outside the active subnet or allowlist | Re-check `GET /api/network/info`; use an address inside `subnet` |
| `NOT_TEAM_HOTSPOT` | Active SSID is not exactly `RSH-devspark` | Connect to the exact hotspot; check for trailing spaces |
| `CONFIRM_REQUIRED` | Body `confirm` is false or missing | Send `{"target":"…","confirm":true}` |
| `CONFIRM_HEADER_REQUIRED` | Missing anti-CSRF header | Add `-H 'X-CyberQuest-Confirm: 1'` to every POST/PUT/DELETE |
| `NMAP_NOT_FOUND` | Nmap executable missing or configured path incorrect | Install Nmap or set `cyberquest.nmap.binary` to its full path; on Windows see section 16 |
| `NMAP_PERMISSION` | No raw access, Npcap problem, or rejected fallback to `connect()` | Ubuntu: check capabilities (section 2.1). Windows: Npcap and administrator terminal (section 16) |
| `NMAP_FAILED` | Other process error, timeout, storage error, or invalid merged XML | Check `GET /api/scans/{id}` `error` and the app log; retry after fixing |
| `PARSE_ERROR` | Nmap produced invalid XML, or imported file is invalid | Validate with the Python snippet in section 7.5; re-capture or use a committed capture |
| Scan stuck in `running` | Nmap still working (worst case ~360 s TCP + 180 s UDP) | Wait; `pgrep -af nmap`; a restart marks interrupted scans `failed`/`INTERRUPTED`; do not start a parallel scan |
| Docker container unavailable | Lab not started, image pull failed, name conflict | `( cd lab && docker compose ps )`, `docker compose logs`; run `lab-up.sh`; use the documented one-time migration for old ad-hoc containers |
| Before/After has unconfirmed findings | The banners device disappeared from the after-scan | Ensure `cyberquest-banners` is running at `172.28.0.15`; use `lab-remediate.sh`, never `docker compose stop banners` |
| SQLite database unavailable | Wrong working directory, permissions, or locked file | Run from `cyberquest/`; ensure `./data` is writable; check app log; do not delete `data/` |
| Frontend polling timeout | UI polls 75 × 4 s = 300 s; a slow scan can take up to ~540 s | The backend scan continues; query `GET /api/scans/{id}` or refresh after it finishes; do not start another scan |

---

## 12. Frontend startup

### 12.1 Development (hot reload)

```bash
# terminal 1: backend with dev profile (allows http://localhost:5173)
./mvnw -pl app spring-boot:run -Dspring-boot.run.profiles=dev

# terminal 2: Vite (proxies /api to 127.0.0.1:8080)
cd frontend
npm ci
npm run dev
# open http://localhost:5173
```

`npm ci` needs the npm registry unless `frontend/node_modules` already exists. Node.js
20+ and npm are required.

### 12.2 Single JAR with the built frontend

Spring serves `classpath:/static/` and falls back to `index.html` for React routes
(`app/src/main/java/ro/cyberquest/app/web/SpaConfig.java`). Vite writes to
`frontend/dist`, which is not on the classpath, so copy it before packaging:

```bash
cd frontend
npm ci
npm run build

cd ..
mkdir -p app/src/main/resources/static
cp -r frontend/dist/. app/src/main/resources/static/

./mvnw -q -DskipTests package
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar
# open http://127.0.0.1:8080
```

`app/src/main/resources/static/` is gitignored. A code comment in `SpaConfig`
mentions a future `run.sh` (A13) that automates this copy; no such script exists in
this checkout, so the manual copy above is required. Without `static/index.html`,
`/` returns 404 (the API still works).

---

## 13. Offline fallback

Use this when the hotspot is unavailable, live scanning fails, or there is no network.

The application itself needs no internet. The committed captures are enough:

- `lab/before.xml` and `lab/after.xml` — the verified A7 demonstration.
- `lab/scan_01.xml`, `lab/scan_02.xml`, `lab/scan_03.xml` — A4 captures
  (all services, banners stopped, all services restored).

Start the backend as usual (section 4) and import the files:

```bash
BEFORE_ID=$(curl -sS -X POST http://127.0.0.1:8080/api/scans/import \
  -H 'X-CyberQuest-Confirm: 1' -F "file=@lab/before.xml" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["scan_id"])')
AFTER_ID=$(curl -sS -X POST http://127.0.0.1:8080/api/scans/import \
  -H 'X-CyberQuest-Confirm: 1' -F "file=@lab/after.xml" \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["scan_id"])')
curl -sS "http://127.0.0.1:8080/api/scans/$BEFORE_ID/compare/$AFTER_ID" | python3 -m json.tool
```

This yields the same 5 resolved / 0 unverified / 0 → 55 result without Docker, Nmap,
or the hotspot.

You can also import any capture for history and trace:

```bash
curl -sS -X POST http://127.0.0.1:8080/api/scans/import \
  -H 'X-CyberQuest-Confirm: 1' -F "file=@lab/scan_01.xml" | python3 -m json.tool
```

Teaching point: `scan_02.xml` was captured with the banners container **stopped**, so
comparing `scan_01` → `scan_02` shows `findings_unverified` for `172.28.0.15`. That is
exactly why a disappeared device must not be reported as remediated; use
`before.xml` → `after.xml` for the resolved demonstration.

Dependencies that still need network access:

- The first Maven run downloads Maven 3.9.9 and dependencies; later runs use the local
  cache.
- `npm ci` needs the npm registry unless `node_modules` already exists.
- The first Docker lab start pulls images unless they are cached.
- Live scanning needs the hotspot and Nmap, but no internet.

The frontend served from a JAR that already contains `static/` works offline. Building
the frontend in this environment was **not** verified (no `node_modules` and no built
`static/` were present), so do not claim a from-scratch offline frontend build.

---

## 14. Manual verification checklist

Run these after preparing the laptop:

- [ ] `java -version` reports 21; `./mvnw -v` reports Java 21.
- [ ] `getcap "$(command -v nmap)"` contains `cap_net_raw`.
- [ ] `GET /api/network/info` matches `ip -4 addr` and `ip -4 route`, with
      `ssid = expected_ssid = RSH-devspark` and `is_team_hotspot: true`.
- [ ] The five `GuardCheckCommand` cases return the documented codes.
- [ ] `POST /api/scans/live` with a single authorized IP returns 202.
- [ ] Polling reaches `done`; `GET /api/scans` and `/trace` show the scan.
- [ ] `data/live-scans/` contains a valid `nmaprun` XML.
- [ ] Restarting the backend preserves the scan in SQLite.
- [ ] `lab/before.xml` → `lab/after.xml` comparison returns 5 resolved,
      0 unverified, 0 new, score 0 → 55.
- [ ] `lab-remediate.sh` leaves `cyberquest-banners` running at `172.28.0.15`.
- [ ] `./mvnw -q test` passes (full suite) and `./mvnw -q -DskipTests package` succeeds.
- [ ] Gitleaks status is recorded, including the known `AgentTest.java` findings.

---

## 15. Pre-merge check (A12)

Run from any directory; the script resolves the repository root itself:

```bash
bash scripts/check.sh
```

| Gate | What it verifies |
|---|---|
| Maven tests | `./mvnw -q test` succeeds (process exit code, not printed text) |
| Maven package | `./mvnw -q -DskipTests package`; the app, engine and agent JARs exist |
| Validation Set | the real engine (`CyberQuestCli`) analyzes V1–V7; `findings.csv` and `scores.csv` match the official expected CSVs |
| Determinism | the same input is analyzed twice; both output CSVs have identical SHA-256 |
| Gitleaks | `gitleaks dir . --config .gitleaks.toml`; real findings, values redacted |

Advisory checks: `git diff --check`, Bash syntax, Python syntax, required files, and
the official CSV headers.

The Validation Set is discovered in this order: `$CYBERQUEST_VALIDATION_DIR`,
`fixtures/validation/`, then the sibling
`../RSH2026_public_validation_set/public_validation_set/`. If none is present, that
gate fails; point `CYBERQUEST_VALIDATION_DIR` at the official directory.

Exit codes: `0` only when all five mandatory gates pass; `1` when any fails. Advisory
failures are printed but do not change the exit code.

Dependencies: Java 21, the Maven wrapper, Gitleaks 8.x, Python 3 (already required by
the lab scripts), and the official Validation Set. Docker, Nmap, the backend, the
frontend, and network access are intentionally not required. No container is started,
no Wi-Fi setting is changed, and no scan is performed.

Known issue: Gitleaks currently fails with the two synthetic-token findings in
`agent/src/test/java/ro/cyberquest/agent/AgentTest.java`, plus any additional
findings it reports (the current tree also has a frontend `STORAGE_KEY` match in
`frontend/src/contexts/MissionProgressContext.tsx`). The gate must stay red until the
owners fix them; do not allowlist or suppress them.

Generated validation output goes to a `mktemp` directory that is deleted on exit.
Official fixtures are only copied, never modified.

---

## 16. Windows laptop

The complete PowerShell guide is [RUN-WINDOWS.md](RUN-WINDOWS.md). Run these from
`cyberquest/`:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows\check-env.ps1
.\scripts\windows\run.cmd
```

The **phone creates the hotspot**, named exactly `RSH-devspark`; the Windows
laptop joins as a Wi-Fi client. The Windows laptop **cannot be the target of its
own live SYN/UDP scan**. Choose another authorized device on that hotspot and
use its actual IP inside the detected subnet. Windows live scanning requires
**Nmap, Npcap, and an administrator terminal**; the Ubuntu no-root/setcap advice
does not replace these requirements.

Always start the application in the **same privilege mode**, with or without
administrator, to preserve access to `data/pairing.key`. For a live demo, keep
administrator mode from the first startup. The existing owner ACL can make a key
created elevated inaccessible to a normal startup. `check-env.ps1` only warns;
this Windows adaptation does not change ACL logic or regenerate the key.

Use the installed **Git Bash and real `python.exe` explicitly**, not `bash` or
`python3` aliases from PATH. `scripts/windows/check.cmd` selects these tools,
provides a temporary `python3` adapter for the shell scripts, runs both
`check.sh` and A11, and returns failure if either fails. The existing Gitleaks
gate stays enabled, including the known findings described in section 15.

For a repeatable check that leaves the demo history alone:

```powershell
.\scripts\windows\run.cmd -BuildOnly -SkipFrontend
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows\verify-live.ps1
```

The verification starts a separate instance at `127.0.0.1:18080` with temporary
SQLite, pairing key, output directories, and logs. It reads the real
`/api/network/info`, imports `lab/before.xml` and `lab/after.xml`, checks score
**0 to 55**, **5 resolved**, **0 new**, **0 unverified**, and runs six offline
guard cases (valid target, `8.8.8.8`, private network outside the subnet, `/24`
against `/28`, missing confirmation, wrong SSID), printed as a PASS/FAIL table.
A `/24` target against an active `/28` must give **`OUT_OF_SCOPE`**.
The script does not execute live Nmap. Default mode never touches
`data/cyberquest.db`. Optional `-UseCurrentDb` requires typing exactly
`USE CURRENT DB`, writes the imports to current history, and refuses another
CyberQuest instance or stale running scans; use it only deliberately after a
backup. Only the datasource changes: pairing key, Nmap outputs, and logs remain
temporary in both modes; the existing pairing key and its ACL are untouched.

The former frontend build blocker (missing Network Map `DemoDataProvider.ts`,
caused by the unanchored `data/` rule in `cyberquest/.gitignore`) is resolved: the
file arrived with `origin/main`, and the rule is now anchored (`/data/`, `/app/data/`,
`/agent/data/`). `run.cmd -BuildOnly` builds the full UI again. `-SkipFrontend` above
only shortens the build, because the verification does not use the UI. The
standalone `smart-home-topology/` module still lacks `src/data/DemoDataProvider.ts`
(probable owner `otiliaai`); it is not part of the application build.
