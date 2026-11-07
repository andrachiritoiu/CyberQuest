package ro.cyberquest.app.scan;

import java.nio.file.Path;
import java.util.Objects;

/**
 * Result of one completed live scan.
 *
 * @param target  canonical target returned by ScopeGuard (for example 192.168.1.5/32)
 * @param xmlFile saved, merged TCP+UDP Nmap XML document
 */
public record NmapScanResult(String target, Path xmlFile) {

    public NmapScanResult {
        Objects.requireNonNull(target, "target");
        Objects.requireNonNull(xmlFile, "xmlFile");
    }
}
