package com.cyberquest.engine;

import java.util.List;

/**
 * A scanned device and its associated ports and findings.
 * Lists are required, contain no null elements, and are copied defensively.
 * Use empty lists when no ports or findings are available. Unknown text may be
 * {@code null}. This model stores a masked MAC address; it does not mask it.
 *
 * @param ip device IP address
 * @param hostname reported hostname, if available
 * @param vendor reported vendor, if available
 * @param macMasked already masked MAC address, if available
 * @param deviceType supplied device classification, if available
 * @param ports scanned ports
 * @param findings analysis findings associated with this device
 */
public record Device(
        String ip,
        String hostname,
        String vendor,
        String macMasked,
        String deviceType,
        List<Port> ports,
        List<Finding> findings) {

    public Device {
        ports = List.copyOf(ports);
        findings = List.copyOf(findings);
    }
}
