package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Objects;

/** Generic rule orchestration without parsing, scoring, or framework dependencies. */
public final class DetectionEngine {
    private static final Comparator<String> TEXT = Comparator.nullsFirst(Comparator.naturalOrder());
    private static final Comparator<Finding> FINDING_ORDER = Comparator
            .comparing(Finding::port, Comparator.nullsFirst(Comparator.naturalOrder()))
            .thenComparing(Finding::protocol, TEXT)
            .thenComparing(Finding::code, TEXT)
            .thenComparing(Finding::severity, TEXT)
            .thenComparingInt(Finding::points)
            .thenComparing(Finding::evidenceId, TEXT)
            .thenComparing(Finding::evidence, TEXT);

    private final List<DetectionRule> rules;

    /**
     * Copies the rules in their explicitly supplied evaluation order.
     * The list and its elements must not be null; an empty list is allowed.
     * Rule implementations themselves must satisfy DetectionRule's contract.
     */
    public DetectionEngine(List<DetectionRule> rules) {
        this.rules = List.copyOf(rules);
    }

    /**
     * Evaluates every rule against the same device snapshot with empty findings.
     * Existing findings are replaced, making reanalysis repeatable for compliant
     * rules. Input metadata and ports are preserved without reordering.
     *
     * <p>Output follows rule registration order, then null-first port number,
     * protocol and code order within each rule (remaining fields break ties).
     * Exact duplicates keep their first occurrence. Different protocols remain
     * distinct. Deduplication is local to this call and never crosses devices.
     *
     * @throws IllegalStateException if a rule returns null or null elements,
     *         or findings sharing a key disagree on severity, points, evidenceId,
     *         or evidence; conflicting content is never silently selected
     * @throws NullPointerException if device is null
     */
    public Device analyze(Device device) {
        Objects.requireNonNull(device, "device");
        Device input = withFindings(device, List.of());
        var unique = new LinkedHashMap<FindingKey, Finding>();
        for (int index = 0; index < rules.size(); index++) {
            List<Finding> evaluated = rules.get(index).evaluate(input);
            if (evaluated == null) {
                throw new IllegalStateException("Rule at index " + index + " returned a null list.");
            }
            var ordered = new ArrayList<Finding>(evaluated.size());
            for (Finding finding : evaluated) {
                if (finding == null) {
                    throw new IllegalStateException("Rule at index " + index + " returned a null finding.");
                }
                ordered.add(finding);
            }
            ordered.sort(FINDING_ORDER);
            for (Finding finding : ordered) {
                FindingKey key = FindingKey.from(finding);
                Finding previous = unique.putIfAbsent(key, finding);
                if (previous != null && !previous.equals(finding)) {
                    // Key fields already match; record equality checks all payload
                    // fields without selecting a severity, score, or evidence.
                    throw new IllegalStateException("Conflicting findings for " + key
                            + " from rule at index " + index + ".");
                }
            }
        }
        return withFindings(device, List.copyOf(unique.values()));
    }

    private static Device withFindings(Device device, List<Finding> findings) {
        return new Device(device.ip(), device.hostname(), device.vendor(), device.macMasked(),
                device.deviceType(), device.ports(), findings);
    }
}
