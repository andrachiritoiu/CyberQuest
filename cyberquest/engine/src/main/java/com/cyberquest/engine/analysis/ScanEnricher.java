package com.cyberquest.engine.analysis;

import com.cyberquest.engine.ScanResult;

/** Adds project-defined B6 information to an already analyzed scan. */
public final class ScanEnricher {
    /** Preserves all metadata, findings and the supplied score, including null. */
    public ScanResult enrich(ScanResult scan) {
        var classifier = new DeviceClassifier();
        var devices = scan.devices().stream().map(classifier::classify).toList();
        return new ScanResult(scan.scanId(), scan.file(), scan.network(), scan.status(),
                scan.networkScore(), devices, new RiskPrioritizer().select(devices).orElse(null));
    }
}
