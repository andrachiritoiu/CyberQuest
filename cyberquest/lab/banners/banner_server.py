#!/usr/bin/env python3
"""Simulated, non-authenticating laboratory banners.

Configurable listeners:
  - TCP 2323: telnet negotiation + login banner        (BANNERS_TELNET_ENABLED)
  - TCP 21:   vsFTPd 2.3.4 greeting; every command denied  (BANNERS_FTP_ENABLED)
  - UDP 1900: minimal SSDP/UPnP response               (BANNERS_UPNP_ENABLED)
  - TCP 8080: harmless HTTP status page                (BANNERS_SAFE_HTTP_ENABLED)

The safe HTTP listener exists so the A7 after-scan continues to detect
172.28.0.15 after the vulnerable listeners are disabled.

No command is executed, no credential is accepted, and no file is served.
This process is a scan target only.
"""

import os
import signal
import socket
import socketserver
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TELNET_BANNER = (
    bytes([255, 253, 24])   # IAC DO TERMINAL-TYPE
    + bytes([255, 253, 32])  # IAC DO TERMINAL-SPEED
    + bytes([255, 253, 35])  # IAC DO X-DISPLAY-LOCATION
    + bytes([255, 253, 39])  # IAC DO NEW-ENVIRON
    + b"\r\nUbuntu 8.2 telnetd\r\nlogin: "
)
FTP_BANNER = b"220 (vsFTPd 2.3.4)\r\n"
FTP_DENY = b"530 Permission denied.\r\n"
SSDP_RESPONSE = (
    b"HTTP/1.1 200 OK\r\n"
    b"CACHE-CONTROL: max-age=120\r\n"
    b"EXT:\r\n"
    b"LOCATION: http://172.28.0.15:8081/rootDesc.xml\r\n"
    b"SERVER: Linux/3.14 UPnP/1.1 MiniUPnPd/2.1\r\n"
    b"ST: upnp:rootdevice\r\n"
    b"USN: uuid:cyberquest-lab::upnp:rootdevice\r\n"
    b"\r\n"
)
SAFE_HTTP_BODY = b"""<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>CyberQuest Status</title></head>
<body><h1>CyberQuest Status</h1>
<p>Remediated laboratory target. Vulnerable banner listeners are disabled.</p></body>
</html>
"""


class TcpBannerHandler(socketserver.BaseRequestHandler):
    def handle(self):
        self.request.settimeout(3)
        try:
            self.request.sendall(self.server.banner)
            if self.server.kind == "ftp":
                while True:
                    data = self.request.recv(1024)
                    if not data:
                        break
                    self.request.sendall(FTP_DENY)
            else:
                time.sleep(0.5)
        except (BrokenPipeError, ConnectionResetError, socket.timeout, OSError):
            pass
        finally:
            try:
                self.request.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass


class ThreadingTcpServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

    def __init__(self, address, banner, kind):
        self.banner = banner
        self.kind = kind
        super().__init__(address, TcpBannerHandler)


class UdpSsdpHandler(socketserver.BaseRequestHandler):
    def handle(self):
        data, sock = self.request
        if data:
            sock.sendto(SSDP_RESPONSE, self.client_address)


class ThreadingUdpServer(socketserver.ThreadingUDPServer):
    allow_reuse_address = True
    daemon_threads = True


class SafeHttpHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(SAFE_HTTP_BODY)))
        self.end_headers()
        self.wfile.write(SAFE_HTTP_BODY)

    def log_message(self, fmt, *args):
        # Keep container logs quiet and free of client details.
        pass


class SafeHttpServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def serve(server):
    server.serve_forever(poll_interval=0.5)


def env_flag(name, default):
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def main():
    ftp_enabled = env_flag("BANNERS_FTP_ENABLED", True)
    telnet_enabled = env_flag("BANNERS_TELNET_ENABLED", True)
    upnp_enabled = env_flag("BANNERS_UPNP_ENABLED", True)
    safe_http_enabled = env_flag("BANNERS_SAFE_HTTP_ENABLED", False)
    safe_http_port = int(os.environ.get("BANNERS_SAFE_HTTP_PORT", "8080"))
    if not 1 <= safe_http_port <= 65535:
        raise SystemExit("BANNERS_SAFE_HTTP_PORT must be between 1 and 65535")

    servers = []
    labels = []
    if ftp_enabled:
        servers.append(ThreadingTcpServer(("0.0.0.0", 21), FTP_BANNER, "ftp"))
        labels.append("ftp/21")
    if telnet_enabled:
        servers.append(ThreadingTcpServer(("0.0.0.0", 2323), TELNET_BANNER, "telnet"))
        labels.append("telnet/2323")
    if upnp_enabled:
        servers.append(ThreadingUdpServer(("0.0.0.0", 1900), UdpSsdpHandler))
        labels.append("upnp/1900")
    if safe_http_enabled:
        servers.append(SafeHttpServer(("0.0.0.0", safe_http_port), SafeHttpHandler))
        labels.append(f"safe-http/{safe_http_port}")

    if not servers:
        raise SystemExit("No banner listeners enabled; refusing to start")

    for server in servers:
        threading.Thread(target=serve, args=(server,), daemon=True).start()
    print("banner servers listening: " + ", ".join(labels), flush=True)
    signal.pause()


if __name__ == "__main__":
    main()
