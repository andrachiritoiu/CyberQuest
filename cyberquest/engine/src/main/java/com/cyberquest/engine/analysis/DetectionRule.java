package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import java.util.List;

/**
 * A deterministic, side-effect-free evaluation of one device. Implementations
 * must return a non-null list without null elements, using only supplied data
 * and fixed rule configuration. Return an empty list when there are no findings.
 * Rules must not depend on time, randomness, I/O, or previous findings.
 *
 * <p>Port-level findings identify the port and protocol; device-level findings
 * use null for both. Codes and all finding content come from the official rule
 * specification, not from this infrastructure.
 */
@FunctionalInterface
public interface DetectionRule {
    List<Finding> evaluate(Device device);
}
