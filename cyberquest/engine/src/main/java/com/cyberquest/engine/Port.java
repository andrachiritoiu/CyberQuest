package com.cyberquest.engine;

/**
 * A port reported by a scan. Text fields preserve supplied values without
 * interpreting them; unavailable text may be {@code null}.
 *
 * <p>Public contract update: four nullable components were appended:
 * httpTitle, serviceTunnel, product, and serviceVersion. The original five
 * accessors and five-argument constructor remain available. The legacy
 * constructor leaves new metadata null; it never derives it from version.
 * Record-aware serializers may now expose all nine components. Teammates must
 * review API schemas, serialized payloads, and deserialization expectations.
 * Record equality, hashCode, and toString now include the new components.
 *
 * @param port port number
 * @param protocol transport protocol reported by the scan
 * @param state port state reported by the scan
 * @param service reported service name, if available
 * @param version legacy combined product, version and extra information, if available
 * @param httpTitle Nmap http-title script output, if available
 * @param serviceTunnel service tunnel attribute (for example ssl), if available
 * @param product service product attribute, if available
 * @param serviceVersion service version attribute, if available
 */
public record Port(
        int port,
        String protocol,
        String state,
        String service,
        String version,
        String httpTitle,
        String serviceTunnel,
        String product,
        String serviceVersion) {

    /** Backward-compatible construction without structured scan metadata. */
    public Port(int port, String protocol, String state, String service, String version) {
        this(port, protocol, state, service, version, null, null, null, null);
    }
}
