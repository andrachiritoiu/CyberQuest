#!/usr/bin/env bash
# Create the RSH-<number> WPA2 hotspot used by the CyberQuest demo.
# This intentionally disconnects the Wi-Fi interface from its current network.
set -euo pipefail

usage() {
  cat <<'USAGE'
Usage: hotspot.sh [wifi-interface]

Environment:
  RSH_SSID       Hotspot SSID (default: RSH-2026; must match ^RSH-[0-9]+$)
  RSH_PASSWORD   WPA2 password; generated when omitted
  RSH_CONFIRM    Set to 1 to skip the interactive confirmation

The script prints the hotspot IP and the exact lab-up command to run next.
WPA2 is used for broad adapter compatibility; the specification allows WPA2
or WPA3.
USAGE
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  usage
  exit 0
fi

IFACE="${1:-wlp2s0}"
SSID="${RSH_SSID:-RSH-2026}"
PASSWORD="${RSH_PASSWORD:-}"

if [[ ! "$SSID" =~ ^RSH-[0-9]+$ ]]; then
  echo "error: RSH_SSID must match ^RSH-[0-9]+\$ (for example RSH-2026)" >&2
  exit 1
fi

if ! command -v nmcli >/dev/null 2>&1; then
  echo "error: nmcli is not installed" >&2
  exit 1
fi

DEVICE_LIST="$(nmcli -t -f DEVICE,TYPE device status)"
if ! grep -q "^${IFACE}:wifi" <<<"$DEVICE_LIST"; then
  echo "error: $IFACE is not a Wi-Fi interface" >&2
  exit 1
fi

if [[ -z "$PASSWORD" ]]; then
  PASSWORD="$(head -c 8 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  echo "Generated WPA2 password: $PASSWORD"
fi

if (( ${#PASSWORD} < 8 )); then
  echo "error: RSH_PASSWORD must be at least 8 characters" >&2
  exit 1
fi

echo "This will disconnect $IFACE from its current network and start SSID '$SSID'."
echo "Use only on the authorized Ubuntu demo laptop, never on the venue network."
if [[ "${RSH_CONFIRM:-0}" != "1" ]]; then
  read -r -p "Type 'yes' to continue: " answer
  if [[ "$answer" != "yes" ]]; then
    echo "Aborted."
    exit 1
  fi
fi

nmcli device wifi hotspot ifname "$IFACE" ssid "$SSID" password "$PASSWORD"

CONNECTION="$(nmcli -t -f GENERAL.CONNECTION device show "$IFACE" | sed 's/^GENERAL.CONNECTION://')"
echo
ip -4 -brief addr show "$IFACE"
echo
echo "Hotspot active as connection '${CONNECTION}'."
echo "Next step (replace <ip> with the address above):"
echo "  LAB_BIND_IP=<ip> CYBERQUEST_LAB_CONFIRM=1 ./scripts/lab-up.sh"
echo
echo "To stop the hotspot:"
echo "  nmcli connection down '${CONNECTION}'"
echo
echo "Optional throughput limit (not applied automatically):"
echo "  sudo tc qdisc replace dev $IFACE root tbf rate 10mbit burst 32kbit latency 400ms"
