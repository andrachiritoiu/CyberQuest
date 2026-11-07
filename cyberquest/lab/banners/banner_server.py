#!/usr/bin/env python3
"""Simulated, non-authenticating laboratory banners.

Serves:
  - TCP 2323: telnet negotiation + login banner
  - TCP 21:   vsFTPd 2.3.4 greeting; every command is denied
  - UDP 1900: minimal SSDP/UPnP response

No command is executed, no credential is accepted, and no file is served.
This process is a scan target only.
"""

import signal
import socket
import socketserver
import threading
import time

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


def serve(server):
    server.serve_forever(poll_interval=0.5)


def main():
    servers = [
        ThreadingTcpServer(("0.0.0.0", 21), FTP_BANNER, "ftp"),
        ThreadingTcpServer(("0.0.0.0", 2323), TELNET_BANNER, "telnet"),
        ThreadingUdpServer(("0.0.0.0", 1900), UdpSsdpHandler),
    ]
    for server in servers:
        threading.Thread(target=serve, args=(server,), daemon=True).start()
    print("banner servers listening: ftp/21, telnet/2323, upnp/1900", flush=True)
    signal.pause()


if __name__ == "__main__":
    main()
