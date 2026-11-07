# CyberQuest Live Runbook

This runbook covers the A2/A3/A4 laboratory: hotspot, Docker targets, and the
three Nmap XML captures. A9 extends this document with the full live-demo
procedure.

## Safety rules

- Use only the authorized CyberQuest laboratory.
- Never scan the venue network. `scripts/scan-lab.sh` refuses any target outside
  `127.0.0.0/8` and the dedicated lab subnet `172.28.0.0/24`.
- Publish lab ports only on `127.0.0.1` or the exact `RSH-devspark` hotspot IP.
  Never use `0.0.0.0`.
- Do not add real passwords, keys, or credentials to any lab service.
- Do not delete or modify unrelated Docker containers.

## Lab topology

The lab is an `internal` Docker network (`cyberquest-lab`, `172.28.0.0/24`).
Containers have fixed addresses so captures are deterministic.

| Service | Container | Lab IP | Inside port | Host port (loopback) | Expected finding |
|---|---|---|---|---|---|
| Redis 7 | `cyberquest-redis` | `172.28.0.11` | 6379/tcp | `127.0.0.1:6379` | `DB_EXPOSED` |
| Mosquitto 1.6 | `cyberquest-mqtt` | `172.28.0.12` | 1883/tcp | `127.0.0.1:1883` | `MQTT_EXPOSED` |
| Nginx (“Admin Login”) | `cyberquest-nginx` | `172.28.0.13` | 80/tcp | `127.0.0.1:8081` | `HTTP_ADMIN_CLEARTEXT` |
| OpenSSH (locked account) | `cyberquest-ssh` | `172.28.0.14` | 22/tcp | `127.0.0.1:2222` | `SSH_OPEN` |
| Telnet banner | `cyberquest-banners` | `172.28.0.15` | 2323/tcp | `127.0.0.1:2323` | `TELNET_OPEN` |
| FTP banner (vsFTPd 2.3.4) | `cyberquest-banners` | `172.28.0.15` | 21/tcp | `127.0.0.1:21` | `FTP_CLEARTEXT`, `OUTDATED_SERVICE` |
| UPnP/SSDP responder | `cyberquest-banners` | `172.28.0.15` | 1900/udp | `127.0.0.1:1900/udp` | `UPNP_EXPOSED` |

That is **seven** possible finding types from five target containers, exceeding
A3’s minimum of five. The SSH account is locked, SSH password/public-key auth is
disabled, and the FTP/Telnet handlers never execute commands or accept
credentials.

## One-time migration from the old ad-hoc containers

The three `cyberquest-*` containers that existed before this Compose file were
created with `docker run` and have no Compose labels. Remove **only those three**
before the first `docker compose up`:

```bash
docker stop cyberquest-redis cyberquest-mqtt cyberquest-nginx
docker rm cyberquest-redis cyberquest-mqtt cyberquest-nginx
```

Do not remove unrelated containers, volumes, or images. The old Redis/Mosquitto
volumes are not reused; they can be left in place.

## Start and stop

From `cyberquest/`:

```bash
./scripts/lab-up.sh
```

Default binding is `127.0.0.1`. The script refuses:

- `0.0.0.0` / `::`
- public IP addresses
- non-loopback binds when the active Wi-Fi SSID is not exactly `RSH-devspark`
  (or `RSH-` + `cyberquest.team-name`; trailing spaces and unrelated names are
  rejected)
- non-loopback binds without `CYBERQUEST_LAB_CONFIRM=1`

Hotspot publishing:

```bash
LAB_BIND_IP=<hotspot-ip> CYBERQUEST_LAB_CONFIRM=1 ./scripts/lab-up.sh
```

Stop only the lab:

```bash
./scripts/lab-down.sh
```

## Verify the lab

```bash
# Nginx title must be exactly "Admin Login"
curl -s http://127.0.0.1:8081/ | grep -i '<title>'

# Simulated banners
nc -w2 127.0.0.1 21      # 220 (vsFTPd 2.3.4)
nc -w2 127.0.0.1 2323    # telnet negotiation + login banner

# Service detection on the published ports
nmap -sV -p 2222,6379,1883,8081 127.0.0.1

# Direct lab-network checks (used by the capture scripts)
nmap -sV -p 22,6379,1883,80 172.28.0.14,172.28.0.11,172.28.0.12,172.28.0.13
nmap -sV -p 21,2323 172.28.0.15
nmap -sU -sV -p 1900 172.28.0.15
```

If `nmap` reports `cap_net_raw` errors:

```bash
sudo setcap cap_net_bind_service,cap_net_admin,cap_net_raw+eip "$(command -v nmap)"
```

## Generate the three captures

The five UDP ports come from the official validation set’s `<scaninfo>` lines:

```text
V1_home_basic.xml ... V7_broken.xml:
<scaninfo type="udp" protocol="udp" numservices="5"
          services="53,123,161,1900,5353"/>
```

They are **53, 123, 161, 1900, 5353**. Do not substitute different ports.

Generate all three:

```bash
./scripts/capture-three.sh
```

Or run them individually:

```bash
./scripts/scan-lab.sh 172.28.0.11-15 scan_01   # all services up
# stop only the banners service, then:
./scripts/scan-lab.sh 172.28.0.11-15 scan_02   # Telnet/FTP/UPnP absent
# restart banners, then:
./scripts/scan-lab.sh 172.28.0.11-15 scan_03   # all services restored
```

The default target is the last-octet range `172.28.0.11-15` (the five container
IPs). It deliberately excludes the bridge gateway `172.28.0.1`, which belongs to
the Ubuntu host rather than the lab.

Outputs:

```text
lab/scan_01.xml
lab/scan_02.xml
lab/scan_03.xml
```

### What `scan-lab.sh` runs

Nmap’s TCP top 1000 does **not** include 1883, 2323, or 6379 on this Nmap
version. The script therefore runs three passes and merges them:

1. TCP top 1000 with version detection and `--script http-title`
2. Targeted TCP ports `1883,2323,6379`
3. UDP ports `53,123,161,1900,5353`

All passes use `--max-rate 100`. `lab/merge_nmap_xml.py` merges hosts by IPv4
and combines their ports into one `nmaprun` XML document. The script validates
the merged document and prints every open/open|filtered port.

## A7 — Before/after remediation demonstration

Full details and actual engine results: [`lab/A7-BEFORE-AFTER.md`](../lab/A7-BEFORE-AFTER.md).

```bash
./scripts/lab-up.sh
./scripts/scan-lab.sh 172.28.0.11-15 before
./scripts/lab-remediate.sh
./scripts/scan-lab.sh 172.28.0.11-15 after
./scripts/lab-restore.sh
```

The real engine score increases **0 -> 55** and these findings disappear:

- `HTTP_ADMIN_CLEARTEXT` — nginx admin page replaced with `CyberQuest Status`
- `TELNET_OPEN` — Telnet/2323 listener disabled
- `FTP_CLEARTEXT` — FTP/21 listener disabled
- `OUTDATED_SERVICE` — FTP/21 listener disabled
- `UPNP_EXPOSED` — UPnP/1900 listener disabled

The banners container stays **running at `172.28.0.15`** with a harmless
HTTP status listener on 8080/tcp; the device is present in both scans. The real
comparison API reports **5 resolved** and **0 unverified** findings. Remaining
findings are `DB_EXPOSED`, `SSH_OPEN`, and `UNKNOWN_DEVICE`. Existing captures
`scan_01.xml`, `scan_02.xml`, and `scan_03.xml` are not overwritten, and
`lab/before.xml` is not modified.

## Hotspot (A2)

**Warning:** this disconnects the Wi-Fi interface from its current network.

```bash
./scripts/hotspot.sh wlp2s0
```

The script:

- creates a WPA2 hotspot (the specification allows WPA2 or WPA3)
- defaults to SSID `RSH-devspark` (`RSH-` + team name `devspark`)
- requires `RSH_SSID` to equal that exact value; `CYBERQUEST_TEAM_NAME` changes
  the team name
- generates a random 16-character password unless `RSH_PASSWORD` is set
- prints the hotspot IP and the exact `lab-up.sh` command
- prints an optional `tc` throughput-limit command (not applied automatically)

> **C4 integration:** `ScopeGuard` accepts exactly `RSH-devspark` (from
> `cyberquest.team-name=devspark`). Matching is case-sensitive and does not
> trim: `RSH-devspark ` with a trailing space, `RSH-2026`, and unrelated SSIDs
> are rejected. Create the exact SSID with `./scripts/hotspot.sh` before
> hotspot-mode live scans.

Then publish the lab on the hotspot IP:

```bash
LAB_BIND_IP=<hotspot-ip> CYBERQUEST_LAB_CONFIRM=1 ./scripts/lab-up.sh
```

Stop the hotspot when done (the script prints the connection name):

```bash
nmcli connection down 'Hotspot'
```

### Windows Firewall (manual, on the Windows laptop)

Allow ICMP and the lab test port on the private profile:

```powershell
New-NetFirewallRule -DisplayName "CyberQuest Lab ICMP" -Protocol ICMPv4 -IcmpType 8 -Profile Private -Action Allow
New-NetFirewallRule -DisplayName "CyberQuest Lab TCP 8081" -Protocol TCP -LocalPort 8081 -Profile Private -Action Allow
```

Acceptance test (manual, with the second laptop):

```bash
# Ubuntu -> Windows
ping <windows-hotspot-ip>
nc -vz <windows-hotspot-ip> 8081

# Windows -> Ubuntu (PowerShell)
Test-NetConnection <ubuntu-hotspot-ip> -Port 8081
```

## Troubleshooting

| Symptom | Check |
|---|---|
| `container name is already in use` | The old ad-hoc `cyberquest-*` containers still exist; run the one-time migration commands above. |
| Port already allocated | `ss -ltnup \| grep -E ':(21\|6379\|1883\|8081\|2222\|2323\|1900)\b'` |
| `refusing non-loopback bind` | The active SSID is not exactly `RSH-devspark`; trailing spaces are rejected. Use loopback or start the exact hotspot with `./scripts/hotspot.sh`. |
| No hosts in the XML | `( cd lab && docker compose ps )` and `( cd lab && docker compose logs --tail=50 )` |
| Telnet/FTP not detected | Verify the banner container: `nc -w2 127.0.0.1 21` and `nc -w2 127.0.0.1 2323` |
| UPnP not detected | Verify UDP 1900 is open: `nmap -sU -sV -p 1900 172.28.0.15` |
| Nmap raw-socket error | Set capabilities on `nmap` as shown above. |

## Cleanup

```bash
./scripts/lab-down.sh
```

This removes only the `cyberquest-lab` Compose project. It does not remove
unrelated containers, images, or volumes.
