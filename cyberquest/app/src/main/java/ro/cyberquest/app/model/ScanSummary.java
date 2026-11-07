package ro.cyberquest.app.model;

/** Un rand din GET /api/scans. */
public record ScanSummary(long scanId, String file, Integer networkScore, String createdAt, String source,
                          String status) {
}
