package com.cyberquest.engine;

import java.util.List;

/**
 * Shared result of a scan and its analysis, independent of any web framework.
 * The device list is required, contains no null elements, and is copied
 * defensively. Unknown reference fields may be {@code null}.
 *
 * @param scanId scan identifier
 * @param file source filename or file reference; not the XML contents
 * @param network supplied network identifier
 * @param status status label; allowed values remain a team decision
 * @param networkScore supplied integer score, or null before scoring;
 *                     no range or scoring formula is defined here
 * @param devices scanned devices; use an empty list when none are available
 * @param mostDangerous supplied priority summary, or null when unavailable
 */
public record ScanResult(
        String scanId,
        String file,
        String network,
        String status,
        Integer networkScore,
        List<Device> devices,
        MostDangerous mostDangerous) {

    public ScanResult {
        devices = List.copyOf(devices);
    }
}
