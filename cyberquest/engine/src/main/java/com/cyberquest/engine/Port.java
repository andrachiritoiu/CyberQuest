package com.cyberquest.engine;

/**
 * A port reported by a scan. Text fields preserve supplied values without
 * interpreting them; unavailable text may be {@code null}.
 *
 * @param port port number
 * @param protocol transport protocol reported by the scan
 * @param state port state reported by the scan
 * @param service reported service name, if available
 * @param version reported service version, if available
 */
public record Port(int port, String protocol, String state, String service, String version) {
}
