package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Finding;

/**
 * Provisional finding identity within one device. Kept internal and separate so
 * the policy can be revised after the official specification is available.
 * Port and protocol may be null for a device-level finding. No normalization
 * is performed: codes and protocols are compared exactly as supplied.
 */
record FindingKey(String code, Integer port, String protocol) {
    static FindingKey from(Finding finding) {
        return new FindingKey(finding.code(), finding.port(), finding.protocol());
    }
}
