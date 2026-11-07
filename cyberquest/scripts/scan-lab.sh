#!/usr/bin/env bash
# Generate one merged Nmap XML capture of the authorized CyberQuest lab.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LAB_DIR="$ROOT/lab"
TARGET="${1:-172.28.0.11-15}"
NAME="${2:-scan_01}"

if [[ ! "$NAME" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
  echo "error: capture name may contain only letters, digits, dot, underscore, hyphen" >&2
  exit 1
fi

# Safety fence: never scan the venue network. Only loopback and the
# dedicated CyberQuest Docker lab subnet are authorized for captures.
# TARGET may be a single IP, a CIDR, or a last-octet range (e.g. .11-15).
python3 -I - "$TARGET" <<'PY'
import ipaddress
import sys

raw = sys.argv[1].strip()
allowed = (
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("172.28.0.0/24"),
)


def permitted(ip):
    return any(ip in network for network in allowed)


try:
    if "/" in raw:
        network = ipaddress.ip_network(raw, strict=False)
        if not any(network.subnet_of(item) for item in allowed):
            raise ValueError(f"network {network} is outside the authorized ranges")
    elif "-" in raw:
        start_text, end_text = raw.rsplit("-", 1)
        start = ipaddress.ip_address(start_text)
        end_octet = int(end_text)
        if start.version != 4 or not 0 <= end_octet <= 255:
            raise ValueError(f"invalid range: {raw}")
        base = start.packed[:3]
        for octet in range(start.packed[3], end_octet + 1):
            address = ipaddress.ip_address(base + bytes([octet]))
            if not permitted(address):
                raise ValueError(
                    f"range address {address} is outside the authorized ranges"
                )
    else:
        address = ipaddress.ip_address(raw)
        if not permitted(address):
            raise ValueError(f"address {address} is outside the authorized ranges")
except ValueError as exc:
    sys.exit(f"error: refusing target '{raw}': {exc}")
PY

for tool in nmap python3; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "error: $tool is not installed" >&2
    exit 1
  fi
done

NMAP_BIN="$(command -v nmap)"
CAPS="$(getcap "$NMAP_BIN" 2>/dev/null || true)"
HAVE_RAW=0
if [[ "$EUID" -eq 0 ]] || grep -q 'cap_net_raw' <<<"$CAPS"; then
  HAVE_RAW=1
fi
if [[ "$HAVE_RAW" -eq 0 ]]; then
  echo "error: UDP scanning requires root or cap_net_raw on nmap" >&2
  echo "hint: sudo setcap cap_net_raw,cap_net_admin,cap_net_bind_service+eip $NMAP_BIN" >&2
  exit 1
fi

TCP_SCAN="-sS"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Target: $TARGET"
echo "[1/4] TCP top 1000 + http-title"
nmap "$TCP_SCAN" -n -sV --top-ports 1000 --script http-title \
  --max-rate 100 --max-retries 2 --host-timeout 300s \
  -oX "$TMP/tcp-top.xml" "$TARGET"

echo "[2/4] TCP lab ports: 1883 (MQTT), 2323 (Telnet), 6379 (Redis)"
nmap "$TCP_SCAN" -n -sV -p T:1883,2323,6379 \
  --max-rate 100 --max-retries 2 --host-timeout 300s \
  -oX "$TMP/tcp-lab.xml" "$TARGET"

echo "[3/4] UDP ports: 53, 123, 161, 1900, 5353"
nmap -sU -n -sV --version-light -p U:53,123,161,1900,5353 \
  --max-rate 100 --max-retries 1 --host-timeout 300s \
  -oX "$TMP/udp.xml" "$TARGET"

echo "[4/4] Merging and validating"
OUT="$LAB_DIR/${NAME}.xml"
python3 -I "$ROOT/lab/merge_nmap_xml.py" \
  "$TMP/tcp-top.xml" "$TMP/tcp-lab.xml" "$TMP/udp.xml" \
  -o "$OUT"

python3 -I - "$OUT" <<'PY'
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.argv[1]).getroot()
if root.tag != "nmaprun":
    sys.exit(f"error: {sys.argv[1]} is not an nmaprun document")

hosts = root.findall("host")
open_ports = []
for host in hosts:
    ip = ""
    for address in host.findall("address"):
        if address.get("addrtype") == "ipv4":
            ip = address.get("addr") or ""
            break
    for port in host.findall("./ports/port"):
        state = port.find("state")
        if state is None or state.get("state") not in ("open", "open|filtered"):
            continue
        service = port.find("service")
        name = service.get("name", "?") if service is not None else "?"
        product = service.get("product", "") if service is not None else ""
        version = service.get("version", "") if service is not None else ""
        extra = " ".join(part for part in (product, version) if part)
        open_ports.append(
            f"{ip} {port.get('protocol')}/{port.get('portid')} "
            f"{state.get('state')} {name} {extra}".rstrip()
        )

print(f"valid XML: {sys.argv[1]} ({len(hosts)} hosts, {len(open_ports)} open ports)")
if not hosts:
    print("warning: no hosts found; is the lab running?", file=sys.stderr)
for line in open_ports:
    print("  " + line)
PY
