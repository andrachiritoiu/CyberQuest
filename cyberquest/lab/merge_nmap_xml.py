#!/usr/bin/env python3
"""Merge multiple Nmap XML reports into one well-formed nmaprun document.

The scanner runs separate TCP and UDP passes (and a targeted lab-port pass),
then this script merges hosts by IPv4 address and combines their ports.
No findings or scores are computed here; the engine does that later.
"""

from __future__ import annotations

import argparse
import copy
import os
import sys
import time
import xml.etree.ElementTree as ET


def host_key(host: ET.Element) -> str:
    for address in host.findall("address"):
        if address.get("addrtype") == "ipv4":
            return "ipv4:" + (address.get("addr") or "")
    for address in host.findall("address"):
        return f"{address.get('addrtype')}:{address.get('addr')}"
    hostnames = host.findall("./hostnames/hostname")
    if hostnames:
        return "name:" + (hostnames[0].get("name") or "")
    return ""


def port_sort_key(port: ET.Element) -> tuple[int, int, str]:
    protocol = port.get("protocol", "")
    order = 0 if protocol == "tcp" else 1 if protocol == "udp" else 2
    try:
        number = int(port.get("portid", "0"))
    except ValueError:
        number = 0
    return order, number, protocol


def insert_after(dst: ET.Element, tag: str, child: ET.Element) -> None:
    index = 0
    for position, existing in enumerate(list(dst)):
        if existing.tag == tag:
            index = position + 1
    dst.insert(index, child)


def merge_host(dst: ET.Element, src: ET.Element) -> None:
    if dst.find("status") is None:
        status = src.find("status")
        if status is not None:
            dst.insert(0, copy.deepcopy(status))

    seen_addresses = {
        (address.get("addrtype"), address.get("addr"))
        for address in dst.findall("address")
    }
    for address in src.findall("address"):
        key = (address.get("addrtype"), address.get("addr"))
        if key not in seen_addresses:
            insert_after(dst, "address", copy.deepcopy(address))
            seen_addresses.add(key)

    hostnames = dst.find("hostnames")
    if hostnames is None:
        hostnames = ET.Element("hostnames")
        insert_after(dst, "address", hostnames)
    seen_names = {name.get("name") for name in hostnames.findall("hostname")}
    for name in src.findall("./hostnames/hostname"):
        if name.get("name") not in seen_names:
            hostnames.append(copy.deepcopy(name))
            seen_names.add(name.get("name"))

    ports = dst.find("ports")
    if ports is None:
        ports = ET.Element("ports")
        insert_after(dst, "hostnames", ports)
    for extra in ports.findall("extraports"):
        ports.remove(extra)

    seen_ports = {
        (port.get("protocol"), port.get("portid"))
        for port in ports.findall("port")
    }
    for port in src.findall("./ports/port"):
        key = (port.get("protocol"), port.get("portid"))
        if key not in seen_ports:
            ports.append(copy.deepcopy(port))
            seen_ports.add(key)

    ordered = list(ports.findall("port"))
    for port in ordered:
        ports.remove(port)
    for port in sorted(ordered, key=port_sort_key):
        ports.append(port)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", nargs="+", help="Nmap XML input files")
    parser.add_argument("-o", "--output", required=True, help="merged XML output file")
    args = parser.parse_args()

    roots = []
    for path in args.inputs:
        try:
            root = ET.parse(path).getroot()
        except (OSError, ET.ParseError) as exc:
            print(f"error: cannot read {path}: {exc}", file=sys.stderr)
            return 1
        if root.tag != "nmaprun":
            print(f"error: {path} root is {root.tag}, expected nmaprun", file=sys.stderr)
            return 1
        roots.append(root)

    first = roots[0]
    output = ET.Element("nmaprun", dict(first.attrib))

    seen_scaninfo = set()
    for root in roots:
        for scaninfo in root.findall("scaninfo"):
            key = (
                scaninfo.get("type"),
                scaninfo.get("protocol"),
                scaninfo.get("numservices"),
                scaninfo.get("services"),
            )
            if key not in seen_scaninfo:
                output.append(copy.deepcopy(scaninfo))
                seen_scaninfo.add(key)

    hosts: dict[str, ET.Element] = {}
    for root in roots:
        for host in root.findall("host"):
            key = host_key(host) or f"unknown:{len(hosts)}"
            if key not in hosts:
                hosts[key] = copy.deepcopy(host)
            else:
                merge_host(hosts[key], host)

    for host in hosts.values():
        for extra in host.findall("./ports/extraports"):
            ports = host.find("ports")
            if ports is not None:
                ports.remove(extra)
        output.append(host)

    up = sum(
        1
        for host in hosts.values()
        if host.find("status") is not None
        and host.find("status").get("state") == "up"
    )
    total = len(hosts)

    runstats = ET.SubElement(output, "runstats")
    now = time.strftime("%a %b %d %H:%M:%S %Y")
    ET.SubElement(
        runstats,
        "finished",
        {
            "time": str(int(time.time())),
            "timestr": now,
            "elapsed": "0",
            "summary": "merged by merge_nmap_xml.py",
            "exit": "success",
        },
    )
    ET.SubElement(
        runstats,
        "hosts",
        {"up": str(up), "down": str(total - up), "total": str(total)},
    )

    ET.indent(output, space="  ")
    output_path = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    body = ET.tostring(output, encoding="utf-8")
    with open(output_path, "wb") as handle:
        handle.write(b'<?xml version="1.0" encoding="UTF-8"?>\n')
        handle.write(b"<!DOCTYPE nmaprun>\n")
        handle.write(body)
        handle.write(b"\n")

    port_count = sum(len(host.findall(".//port")) for host in hosts.values())
    print(f"merged {len(roots)} report(s): {total} host(s), {port_count} port(s) -> {output_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
