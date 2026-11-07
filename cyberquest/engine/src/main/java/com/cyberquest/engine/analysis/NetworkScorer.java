package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import java.util.List;

/** Official per-file score, computed from findings after rule evaluation. */
public final class NetworkScorer {
    private NetworkScorer() { }

    /**
     * max(0, 100 - sum of all finding points). No deduplication or weighting is
     * applied here: the detection engine supplies the complete finding lists.
     * Port states are evaluated by rules, not reinterpreted during scoring.
     */
    public static int score(List<Device> devices) {
        long points = 0;
        for (Device device : devices) {
            for (Finding finding : device.findings()) {
                points += finding.points();
            }
        }
        return (int) Math.max(0L, 100L - points);
    }
}
