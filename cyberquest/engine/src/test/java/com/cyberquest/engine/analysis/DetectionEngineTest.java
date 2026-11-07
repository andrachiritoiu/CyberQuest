package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.Port;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

/** Dependency-free infrastructure tests. All finding values and rules are fake. */
public final class DetectionEngineTest {
    private static int passed;

    public static void main(String[] args) {
        run("explicit evaluation order and isolated rule input", DetectionEngineTest::evaluationOrder);
        run("deterministic ordering despite rule output order", DetectionEngineTest::ordering);
        run("duplicates within and across rules", DetectionEngineTest::duplicates);
        run("conflicting severity, points, evidenceId and evidence", DetectionEngineTest::conflicts);
        run("TCP, UDP, device and code identities remain distinct", DetectionEngineTest::distinctKeys);
        run("new immutable device preserves metadata and ports", DetectionEngineTest::preservation);
        run("repeatable analysis replaces old findings", DetectionEngineTest::repeatability);
        run("constructor copies rule registration order", DetectionEngineTest::ruleListCopy);
        run("deduplication is local to each device", DetectionEngineTest::perDevice);
        run("empty rules and empty findings", DetectionEngineTest::emptyRules);
        run("null rule results fail explicitly", DetectionEngineTest::invalidResults);
        run("null inputs are rejected", DetectionEngineTest::invalidInputs);
        run("rule failures propagate without partial output", DetectionEngineTest::ruleFailure);
        run("nullable finding fields have stable ordering", DetectionEngineTest::nullableFields);
        System.out.println("Passed " + passed + " detection infrastructure tests.");
    }

    private static void evaluationOrder() {
        List<Integer> calls = new ArrayList<>();
        Finding first = finding("fake-z", 99, "tcp");
        Finding second = finding("fake-a", 1, "tcp");
        var engine = new DetectionEngine(List.of(device -> {
            calls.add(1);
            equal(List.of(), device.findings());
            return List.of(first);
        }, device -> {
            calls.add(2);
            equal(List.of(), device.findings());
            return List.of(second);
        }));
        equal(List.of(first, second), engine.analyze(device(List.of(second))).findings());
        equal(List.of(1, 2), calls);
    }

    private static void ordering() {
        Finding global = finding("fake-device", null, null);
        Finding tcpA = finding("fake-a", 53, "tcp");
        Finding tcpZ = finding("fake-z", 53, "tcp");
        Finding udp = finding("fake-a", 53, "udp");
        Finding later = finding("fake-a", 443, "tcp");
        List<Finding> expected = List.of(global, tcpA, tcpZ, udp, later);
        var forward = new DetectionEngine(List.of(d -> List.of(later, udp, tcpZ, global, tcpA)));
        var reverse = new DetectionEngine(List.of(d -> List.of(tcpA, global, tcpZ, udp, later)));
        equal(expected, forward.analyze(device(List.of())).findings());
        equal(expected, reverse.analyze(device(List.of())).findings());
    }

    private static void duplicates() {
        Finding value = finding("fake", 80, "tcp");
        Finding copy = finding("fake", 80, "tcp");
        var engine = new DetectionEngine(List.of(d -> List.of(value, copy), d -> List.of(copy)));
        equal(List.of(value), engine.analyze(device(List.of())).findings());
    }

    private static void conflicts() {
        Finding base = finding("fake", 80, "tcp");
        for (Finding conflict : List.of(
                new Finding("fake", 80, "tcp", "different-test-label", 7, "test-id", "test-evidence"),
                new Finding("fake", 80, "tcp", "test-label", 8, "test-id", "test-evidence"),
                new Finding("fake", 80, "tcp", "test-label", 7, "other-id", "test-evidence"),
                new Finding("fake", 80, "tcp", "test-label", 7, "test-id", "other-evidence"))) {
            for (var engine : List.of(
                    new DetectionEngine(List.of(d -> List.of(base, conflict))),
                    new DetectionEngine(List.of(d -> List.of(base), d -> List.of(conflict))))) {
                var error = expect(IllegalStateException.class, () -> engine.analyze(device(List.of())));
                if (!error.getMessage().contains("Conflicting findings")) {
                    throw new AssertionError("Conflict error must be explicit");
                }
            }
        }
    }

    private static void distinctKeys() {
        List<Finding> findings = List.of(finding("fake", null, null), finding("fake", 53, "tcp"),
                finding("other-fake", 53, "tcp"), finding("fake", 53, "udp"));
        equal(findings, new DetectionEngine(List.of(d -> findings)).analyze(device(List.of())).findings());
    }

    private static void preservation() {
        var original = device(List.of(finding("old-fake", null, null)));
        Finding fresh = finding("new-fake", null, null);
        Device result = new DetectionEngine(List.of(d -> List.of(fresh))).analyze(original);
        if (result == original) {
            throw new AssertionError("Must return a new Device");
        }
        equal(original.ip(), result.ip());
        equal(original.hostname(), result.hostname());
        equal(original.vendor(), result.vendor());
        equal(original.macMasked(), result.macMasked());
        equal(original.deviceType(), result.deviceType());
        equal(original.ports(), result.ports());
        equal(List.of(finding("old-fake", null, null)), original.findings());
        equal(List.of(fresh), result.findings());
        expect(UnsupportedOperationException.class, result.findings()::clear);
        expect(UnsupportedOperationException.class, result.ports()::clear);
    }

    private static void repeatability() {
        Finding fresh = finding("fake", null, null);
        var engine = new DetectionEngine(List.of(d -> List.of(fresh)));
        Device input = device(List.of(finding("old-fake", 10, "udp")));
        Device output = engine.analyze(input);
        equal(output, engine.analyze(input));
        equal(output, engine.analyze(output));
        equal(List.of(fresh), output.findings());
    }

    private static void ruleListCopy() {
        List<DetectionRule> rules = new ArrayList<>();
        Finding value = finding("fake", null, null);
        rules.add(d -> List.of(value));
        var engine = new DetectionEngine(rules);
        rules.clear();
        equal(List.of(value), engine.analyze(device(List.of())).findings());
    }

    private static void perDevice() {
        var engine = new DetectionEngine(List.of(d -> List.of(finding("fake", null, null))));
        Device first = device(List.of());
        Device second = new Device("2001:db8::1", null, null, null, null, List.of(), List.of());
        equal(1, engine.analyze(first).findings().size());
        equal(1, engine.analyze(second).findings().size());
        equal(List.of(), second.findings());
    }

    private static void emptyRules() {
        Device input = device(List.of(finding("old-fake", null, null)));
        equal(List.of(), new DetectionEngine(List.of()).analyze(input).findings());
        equal(List.of(), new DetectionEngine(List.of(d -> List.of())).analyze(input).findings());
    }

    private static void invalidResults() {
        expect(IllegalStateException.class,
                () -> new DetectionEngine(List.of(d -> null)).analyze(device(List.of())));
        expect(IllegalStateException.class,
                () -> new DetectionEngine(List.of(d -> Arrays.asList((Finding) null)))
                        .analyze(device(List.of())));
    }

    private static void invalidInputs() {
        expect(NullPointerException.class, () -> new DetectionEngine(null));
        expect(NullPointerException.class,
                () -> new DetectionEngine(Arrays.asList((DetectionRule) null)));
        expect(NullPointerException.class, () -> new DetectionEngine(List.of()).analyze(null));
    }

    private static void ruleFailure() {
        var failure = new IllegalArgumentException("fake rule failure");
        Device input = device(List.of());
        var engine = new DetectionEngine(List.of(d -> List.of(finding("fake", null, null)), d -> {
            throw failure;
        }));
        equal(failure, expect(IllegalArgumentException.class, () -> engine.analyze(input)));
        equal(List.of(), input.findings());
    }

    private static void nullableFields() {
        Finding noCode = new Finding(null, null, null, null, 0, null, null);
        Finding withCode = new Finding("fake", null, null, null, 0, null, null);
        equal(List.of(noCode, withCode), new DetectionEngine(List.of(d -> List.of(withCode, noCode)))
                .analyze(device(List.of())).findings());
    }

    private static Device device(List<Finding> findings) {
        return new Device("192.0.2.1", "test-host", "test-vendor", "AA:BB:CC:**:**:**", "test-type",
                List.of(new Port(443, "tcp", "closed", "https", "test-version",
                                "test-title", "ssl", "test-product", "test-service-version"),
                        new Port(53, "udp", "open|filtered", null, null)), findings);
    }

    private static Finding finding(String code, Integer port, String protocol) {
        return new Finding(code, port, protocol, "test-label", 7, "test-id", "test-evidence");
    }

    private static <T extends RuntimeException> T expect(Class<T> type, Runnable action) {
        try {
            action.run();
        } catch (RuntimeException error) {
            if (type.isInstance(error)) {
                return type.cast(error);
            }
            throw new AssertionError("Expected " + type.getSimpleName(), error);
        }
        throw new AssertionError("Expected " + type.getSimpleName());
    }

    private static void equal(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) {
            throw new AssertionError("Expected " + expected + ", got " + actual);
        }
    }

    private static void run(String name, Runnable test) {
        test.run();
        passed++;
        System.out.println("PASS: " + name);
    }
}
