package ro.cyberquest.app.model;

import java.util.List;

/**
 * Raspunsul GET /api/scans/{id}. Ordinea campurilor = ordinea din JSON.
 * {@code error} este null cand status != "failed".
 */
public record ScanRecord(long scanId, String status, String error, String source, String file, String network,
                         String createdAt, Integer networkScore, MostDangerous mostDangerous, String firstFixCode,
                         List<DeviceView> devices, List<FindingView> findings) {

    public static final String RUNNING = "running";
    public static final String DONE = "done";
    public static final String FAILED = "failed";

    public static final String SOURCE_IMPORT = "import";
    public static final String SOURCE_LIVE = "live";

    public ScanRecord {
        devices = devices == null ? List.of() : List.copyOf(devices);
        findings = findings == null ? List.of() : List.copyOf(findings);
    }
}
