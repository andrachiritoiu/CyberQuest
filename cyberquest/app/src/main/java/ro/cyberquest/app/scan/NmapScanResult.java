package ro.cyberquest.app.scan;

import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Result of one completed live scan.
 *
 * @param target    canonical target returned by ScopeGuard (for example 192.168.1.5/32)
 * @param xmlFile   saved, merged Nmap XML document (TCP + UDP, plus hosts found by host discovery)
 * @param discovery summary of the optional ARP host-discovery stage (counts only, no addresses)
 */
public record NmapScanResult(String target, Path xmlFile, Discovery discovery) {

    public NmapScanResult {
        Objects.requireNonNull(target, "target");
        Objects.requireNonNull(xmlFile, "xmlFile");
        discovery = discovery == null ? Discovery.disabled() : discovery;
    }

    public NmapScanResult(String target, Path xmlFile) {
        this(target, xmlFile, Discovery.disabled());
    }

    /**
     * @param status     "disabled", "ok" or "failed"
     * @param hostsFound hosts that answered the ARP discovery stage
     * @param hostsAdded hosts that only the discovery stage found (missed by the TCP and UDP passes)
     * @param warnings   short, address-free messages; the scan continued in every case
     */
    public record Discovery(String status, int hostsFound, int hostsAdded, List<String> warnings) {
        public Discovery {
            warnings = List.copyOf(warnings == null ? List.of() : warnings);
        }

        public static Discovery disabled() {
            return new Discovery("disabled", 0, 0, List.of());
        }

        /** Trace/API form (snake_case keys, counts only). */
        public Map<String, Object> toDetail() {
            Map<String, Object> detail = new LinkedHashMap<>();
            detail.put("status", status);
            detail.put("hosts_found", hostsFound);
            detail.put("hosts_added", hostsAdded);
            detail.put("warnings", warnings);
            return detail;
        }
    }
}
