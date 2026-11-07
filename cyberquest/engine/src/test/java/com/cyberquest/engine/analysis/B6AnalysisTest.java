package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.MostDangerous;
import com.cyberquest.engine.Port;
import com.cyberquest.engine.ScanResult;
import com.cyberquest.engine.batch.BatchAnalyzer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/** Tests the approved project policies, not official classification requirements. */
public final class B6AnalysisTest {
    private static int passed;
    private static final DeviceClassifier CLASSIFIER = new DeviceClassifier();
    private static final RiskPrioritizer RISK = new RiskPrioritizer();

    public static void main(String[] args) throws Exception {
        run("router hostname tokens", () -> hostname("router", "Home-ROUTER.local", "gateway"));
        run("printer hostname tokens", () -> hostname("printer", "Office-Printer.local"));
        run("camera hostname tokens", () -> hostname("camera", "Camera", "outdoor-ipcam"));
        run("phone hostname tokens", () -> hostname("phone", "PHONE", "Alice-iPhone"));
        run("computer hostname tokens", () -> hostname("computer", "laptop", "DESKTOP", "workstation", "office-pc"));
        run("unknown without evidence or from vendor alone", B6AnalysisTest::unknown);
        run("open service classification including nonstandard ports", B6AnalysisTest::services);
        run("whole-token hostname matching", B6AnalysisTest::wholeTokens);
        run("conflicting evidence yields unknown", B6AnalysisTest::conflicts);
        run("existing nonblank classifications are preserved", B6AnalysisTest::existing);
        run("classification preserves metadata, ports and findings", B6AnalysisTest::preservation);
        run("classification does not change UNKNOWN_DEVICE rule", B6AnalysisTest::officialUnknown);
        run("risk total wins over highest severity", B6AnalysisTest::totalRisk);
        run("risk totals are not clamped per device", B6AnalysisTest::unclamped);
        run("highest severity breaks equal-point ties", B6AnalysisTest::severityTie);
        run("high counts break ties", B6AnalysisTest::highTie);
        run("medium counts break ties", B6AnalysisTest::mediumTie);
        run("low counts break ties with synthetic comparator data", B6AnalysisTest::lowTie);
        run("numeric IPv4 comparison", B6AnalysisTest::ipv4);
        run("numeric IPv6 comparison and compression", B6AnalysisTest::ipv6);
        run("IPv4 versus IPv6 family order", B6AnalysisTest::families);
        run("embedded IPv4 and scoped IPv6", B6AnalysisTest::specialIpv6);
        run("missing, invalid and hostname IP fallbacks", B6AnalysisTest::invalidIps);
        run("first fix severity, points and alphabetical code", B6AnalysisTest::firstFix);
        run("first fix port, protocol and stable evidence tie-breaks", B6AnalysisTest::fixTies);
        run("empty, safe and SSH-only scans", B6AnalysisTest::safe);
        run("duplicate IP tie uses actual first fix", B6AnalysisTest::duplicateIp);
        run("repeatability and independence of input order", B6AnalysisTest::repeatability);
        run("ScanResult enrichment preserves contract and score", B6AnalysisTest::scanEnrichment);
        run("batch integration with synthetic XML and parse error", B6AnalysisTest::batchIntegration);
        System.out.println("Passed " + passed + " B6 project-policy test groups.");
    }

    private static void hostname(String expected, String... names) {
        for (String name : names) {
            equal(expected, CLASSIFIER.classify(device("192.0.2.1", name, List.of(), List.of())).deviceType());
        }
    }

    private static void unknown() {
        equal("unknown", CLASSIFIER.classify(device(null, null, List.of(), List.of())).deviceType());
        var vendorOnly = new Device("192.0.2.1", null, "Printer Router Camera Vendor", null, null, List.of(), List.of());
        equal("unknown", CLASSIFIER.classify(vendorOnly).deviceType());
    }

    private static void services() {
        for (String service : List.of("jetdirect", "ipp", "rtsp")) {
            String type = service.equals("rtsp") ? "camera" : "printer";
            equal(type, CLASSIFIER.classify(device("192.0.2.1", null,
                    List.of(port(service, "open")), List.of())).deviceType());
            for (String state : new String[] {"closed", "filtered", "open|filtered", "OPEN", null}) {
                equal("unknown", CLASSIFIER.classify(device("192.0.2.1", null,
                        List.of(port(service, state)), List.of())).deviceType());
            }
        }
        equal("unknown", CLASSIFIER.classify(device("192.0.2.1", null,
                List.of(new Port(9100, "tcp", "open", "http", null)), List.of())).deviceType());
    }

    private static void wholeTokens() {
        for (String name : List.of("routerish", "smartphone", "myprinter", "ipcamera", "desktop123", "pc2", "épc")) {
            equal("unknown", CLASSIFIER.classify(device("192.0.2.1", name, List.of(), List.of())).deviceType());
        }
        hostname("computer", "MY_PC.local");
    }

    private static void conflicts() {
        equal("unknown", CLASSIFIER.classify(device("192.0.2.1", "router-printer", List.of(), List.of())).deviceType());
        equal("unknown", CLASSIFIER.classify(device("192.0.2.1", "phone", List.of(port("rtsp", "open")), List.of())).deviceType());
        equal("unknown", CLASSIFIER.classify(device("192.0.2.1", null,
                List.of(port("rtsp", "open"), port("ipp", "open")), List.of())).deviceType());
        equal("printer", CLASSIFIER.classify(device("192.0.2.1", "printer",
                List.of(port("ipp", "open"), port("jetdirect", "open")), List.of())).deviceType());
    }

    private static void existing() {
        var existing = new Device("192.0.2.1", "router", null, null, "custom-existing-type",
                List.of(port("rtsp", "open")), List.of());
        equal(existing, CLASSIFIER.classify(existing));
        var blank = new Device("192.0.2.1", "router", null, null, " ", List.of(), List.of());
        equal("router", CLASSIFIER.classify(blank).deviceType());
    }

    private static void preservation() {
        var input = new Device("192.0.2.1", "printer", "vendor", "AA:BB:CC:**:**:**", null,
                List.of(port("ipp", "open")), List.of(f("UNKNOWN_DEVICE", "low", 5)));
        var output = CLASSIFIER.classify(input);
        equal(new Device(input.ip(), input.hostname(), input.vendor(), input.macMasked(),
                "printer", input.ports(), input.findings()), output);
        equal(null, input.deviceType());
        equal(input.findings(), output.findings());
    }

    private static void officialUnknown() {
        var engine = OfficialDetectionRules.engine();
        var input = device("192.0.2.1", null, List.of(port("jetdirect", "open")), List.of());
        equal(engine.analyze(input).findings(), engine.analyze(CLASSIFIER.classify(input)).findings());
        require(engine.analyze(CLASSIFIER.classify(input)).findings().stream()
                .anyMatch(finding -> finding.code().equals("UNKNOWN_DEVICE")));
    }

    private static Device risk(String ip, Finding... findings) {
        return device(ip, null, List.of(), List.of(findings));
    }

    private static void winner(String ip, Device... devices) {
        equal(ip, RISK.select(List.of(devices)).orElseThrow().ip());
        var reversed = new ArrayList<>(List.of(devices));
        Collections.reverse(reversed);
        equal(ip, RISK.select(reversed).orElseThrow().ip());
    }

    private static void totalRisk() {
        winner("192.0.2.10", risk("192.0.2.2", f("TELNET_OPEN", "high", 20)),
                risk("192.0.2.10", f("FTP_CLEARTEXT", "medium", 10),
                        f("MQTT_EXPOSED", "medium", 10), f("SNMP_EXPOSED", "medium", 10)));
    }

    private static void unclamped() {
        Finding high = f("TELNET_OPEN", "high", 20);
        winner("192.0.2.10", risk("192.0.2.2", high, high, high, high, high, high),
                risk("192.0.2.10", high, high, high, high, high, high, high));
    }

    private static void severityTie() {
        winner("192.0.2.10", risk("192.0.2.2", f("FTP_CLEARTEXT", "medium", 10), f("MQTT_EXPOSED", "medium", 10)),
                risk("192.0.2.10", f("TELNET_OPEN", "high", 20)));
    }

    private static void highTie() {
        winner("192.0.2.10", risk("192.0.2.2", f("TELNET_OPEN", "high", 20),
                f("FTP_CLEARTEXT", "medium", 10), f("MQTT_EXPOSED", "medium", 10)),
                risk("192.0.2.10", f("TELNET_OPEN", "high", 20), f("RDP_EXPOSED", "high", 20)));
    }

    private static void mediumTie() {
        Finding low = f("UNKNOWN_DEVICE", "low", 5);
        winner("192.0.2.10", risk("192.0.2.2", f("TELNET_OPEN", "high", 20), low, low, low, low),
                risk("192.0.2.10", f("TELNET_OPEN", "high", 20), f("FTP_CLEARTEXT", "medium", 10),
                        f("MQTT_EXPOSED", "medium", 10)));
    }

    private static void lowTie() {
        // Artificial points exercise this comparator branch; no production rule
        // or official point mapping is changed by these synthetic test findings.
        winner("192.0.2.10", risk("192.0.2.2", f("TEST", "low", 10)),
                risk("192.0.2.10", f("TEST", "low", 5), f("TEST", "low", 5)));
    }

    private static void ipv4() {
        winner("192.0.2.2", risk("192.0.2.10", f("TELNET_OPEN", "high", 20)),
                risk("192.0.2.2", f("TELNET_OPEN", "high", 20)));
        require(RiskPrioritizer.compareIps("10.0.0.255", "10.0.1.0") < 0);
    }

    private static void ipv6() {
        winner("2001:db8::2", risk("2001:db8::10", f("TELNET_OPEN", "high", 20)),
                risk("2001:db8::2", f("TELNET_OPEN", "high", 20)));
        require(RiskPrioritizer.compareIps("::", "::1") < 0);
        // Numeric equivalence falls back to exact original text.
        require(RiskPrioritizer.compareIps("2001:0db8:0:0:0:0:0:2", "2001:db8::2") < 0);
        require(RiskPrioritizer.compareIps("ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff", "bad-ip") < 0);
    }

    private static void families() {
        require(RiskPrioritizer.compareIps("255.255.255.255", "::") < 0);
        winner("192.0.2.1", risk("::1", f("TELNET_OPEN", "high", 20)), risk("192.0.2.1", f("TELNET_OPEN", "high", 20)));
    }

    private static void specialIpv6() {
        require(RiskPrioritizer.compareIps("::ffff:192.0.2.2", "::ffff:192.0.2.10") < 0);
        require(RiskPrioritizer.compareIps("fe80::2%eth0", "fe80::10%eth0") < 0);
        require(RiskPrioritizer.compareIps("1:2:3:4:5:6:192.0.2.2", "bad-ip") < 0);
    }

    private static void invalidIps() {
        for (String invalid : new String[] {null, "", "localhost", "example.invalid", "256.0.0.1", "192.00.2.1",
                "1.2.3", "2001:::1", "1::2::3", "1:2:3:4:5:6:7:8:9", "fe80::1%", "fe80::1%a%b",
                "::ffff:300.0.0.1", "[::1]", "gggg::1", "1:2:3:4:5:6:7"}) {
            require(RiskPrioritizer.compareIps("::1", invalid) < 0);
        }
        require(RiskPrioritizer.compareIps("a-invalid", "z-invalid") < 0);
        require(RiskPrioritizer.compareIps("z-invalid", null) < 0);
        equal(0, RiskPrioritizer.compareIps(null, null));
        winner(null, risk(null, f("TELNET_OPEN", "high", 20)));
    }

    private static void firstFix() {
        Finding high = f("TELNET_OPEN", "high", 20);
        equal(high, RISK.firstFix(risk("192.0.2.1", f("FTP_CLEARTEXT", "medium", 100), high)).orElseThrow());
        Finding bigger = f("TEST-LARGER", "high", 21);
        equal(bigger, RISK.firstFix(risk("192.0.2.1", high, bigger)).orElseThrow());
        equal("DB_EXPOSED", RISK.firstFix(risk("192.0.2.1", high, f("DB_EXPOSED", "high", 20))).orElseThrow().code());
        equal(new MostDangerous("192.0.2.1", "TELNET_OPEN"),
                RISK.select(List.of(risk("192.0.2.1", high))).orElseThrow());
    }

    private static void fixTies() {
        Finding device = detailed(null, null, "b");
        Finding tcp = detailed(22, "tcp", "b");
        Finding udp = detailed(22, "udp", "b");
        Finding larger = detailed(23, "tcp", "b");
        equal(device, RISK.firstFix(risk("ip", udp, larger, tcp, device)).orElseThrow());
        equal(tcp, RISK.firstFix(risk("ip", udp, larger, tcp)).orElseThrow());
        Finding evidence = detailed(22, "tcp", "a");
        equal(evidence, RISK.firstFix(risk("ip", tcp, evidence)).orElseThrow());
    }

    private static void safe() {
        require(RISK.select(List.of()).isEmpty());
        require(RISK.select(List.of(risk("192.0.2.1"))).isEmpty());
        require(RISK.select(List.of(risk("192.0.2.1", f("SSH_OPEN", "info", 0)))).isEmpty());
        require(RISK.firstFix(risk("192.0.2.1", f("SSH_OPEN", "info", 0))).isEmpty());
    }

    private static void duplicateIp() {
        var devices = List.of(risk("192.0.2.1", f("TELNET_OPEN", "high", 20)),
                risk("192.0.2.1", f("DB_EXPOSED", "high", 20)));
        equal(new MostDangerous("192.0.2.1", "DB_EXPOSED"), RISK.select(devices).orElseThrow());
        equal(RISK.select(devices), RISK.select(devices.reversed()));
    }

    private static void repeatability() {
        Device first = risk("2001:db8::10", f("TELNET_OPEN", "high", 20), f("SSH_OPEN", "info", 0));
        Device second = risk("2001:db8::2", f("DB_EXPOSED", "high", 20));
        equal(RISK.select(List.of(first, second)), RISK.select(List.of(second, first)));
        equal(RISK.select(List.of(first, second)), RISK.select(List.of(first, second)));
        Device classified = CLASSIFIER.classify(first);
        equal(classified, CLASSIFIER.classify(classified));
        equal(first.findings(), classified.findings());
    }

    private static void scanEnrichment() {
        var devices = List.of(device("192.0.2.1", "printer", List.of(port("ipp", "open")),
                List.of(f("TELNET_OPEN", "high", 20))));
        var scan = new ScanResult("id", "file.xml", "network", "existing-status", 80, devices, null);
        var enriched = new ScanEnricher().enrich(scan);
        equal(new ScanResult(scan.scanId(), scan.file(), scan.network(), scan.status(), scan.networkScore(),
                List.of(CLASSIFIER.classify(devices.getFirst())), new MostDangerous("192.0.2.1", "TELNET_OPEN")), enriched);
        equal(null, scan.mostDangerous());
        equal(devices.getFirst().findings(), enriched.devices().getFirst().findings());
        equal(NetworkScorer.score(devices), NetworkScorer.score(enriched.devices()));
        equal(enriched, new ScanEnricher().enrich(enriched));
        var empty = new ScanResult(null, "empty.xml", null, null, null, List.of(), new MostDangerous("stale", "stale"));
        var safe = new ScanEnricher().enrich(empty);
        equal(null, safe.mostDangerous());
        equal(null, safe.networkScore());
    }

    private static void batchIntegration() throws Exception {
        Files.createDirectories(Path.of("target"));
        Path root = Files.createTempDirectory(Path.of("target"), "synthetic-b6-");
        try {
            Files.writeString(root.resolve("scan.xml"), """
                    <!DOCTYPE nmaprun><nmaprun><host>
                    <address addrtype="ipv4" addr="192.0.2.2"/>
                    <ports><port protocol="tcp" portid="12345"><state state="open"/>
                      <service name="jetdirect"/></port></ports></host></nmaprun>
                    """);
            Files.writeString(root.resolve("broken.xml"), "<nmaprun>");
            var results = new BatchAnalyzer().analyze(root);
            require(results.get(0).mostDangerous().isEmpty());
            var result = results.get(1);
            equal("printer", result.devices().getFirst().deviceType());
            equal(List.of("PRINTER_RAW_EXPOSED", "UNKNOWN_DEVICE"), result.devices().getFirst().findings()
                    .stream().map(Finding::code).toList());
            equal(90, result.networkScore());
            equal(new MostDangerous("192.0.2.2", "PRINTER_RAW_EXPOSED"), result.mostDangerous().orElseThrow());
        } finally {
            try (var entries = Files.walk(root)) {
                for (Path path : entries.sorted(Comparator.reverseOrder()).toList()) {
                    Files.delete(path);
                }
            }
        }
    }

    private static Finding detailed(Integer port, String protocol, String evidence) {
        return new Finding("TEST", port, protocol, "high", 20, evidence, evidence);
    }

    private static Finding f(String code, String severity, int points) {
        return new Finding(code, null, null, severity, points, "synthetic-id", "synthetic evidence");
    }

    private static Port port(String service, String state) {
        return new Port(12345, "tcp", state, service, null);
    }

    private static Device device(String ip, String hostname, List<Port> ports, List<Finding> findings) {
        return new Device(ip, hostname, null, null, null, ports, findings);
    }

    private static void require(boolean condition) {
        if (!condition) {
            throw new AssertionError("Condition not satisfied");
        }
    }

    private static void equal(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) {
            throw new AssertionError("Expected " + expected + ", got " + actual);
        }
    }

    private static void run(String name, Test test) throws Exception {
        test.run();
        passed++;
        System.out.println("PASS: " + name);
    }

    @FunctionalInterface
    private interface Test {
        void run() throws Exception;
    }
}
