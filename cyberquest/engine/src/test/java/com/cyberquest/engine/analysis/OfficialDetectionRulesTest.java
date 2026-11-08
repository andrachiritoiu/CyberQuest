package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.Port;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;

/** Synthetic unit examples, not official V1–V7 fixtures or validation results. */
public final class OfficialDetectionRulesTest {
    private static int passed;

    public static void main(String[] args) throws Exception {
        var cases = List.of(
                new Case(OfficialDetectionRules.TELNET_OPEN, "telnet", "tcp", "high", 20),
                new Case(OfficialDetectionRules.RDP_EXPOSED, "ms-wbt-server", "tcp", "high", 20),
                new Case(OfficialDetectionRules.VNC_EXPOSED, "vnc", "tcp", "high", 20),
                new Case(OfficialDetectionRules.DB_EXPOSED, "mysql", "tcp", "high", 20),
                new Case(OfficialDetectionRules.CAMERA_STREAM_EXPOSED, "rtsp", "tcp", "high", 20),
                new Case(OfficialDetectionRules.OUTDATED_SERVICE, "ftp", "tcp", "high", 20),
                new Case(OfficialDetectionRules.FTP_CLEARTEXT, "ftp", "tcp", "medium", 10),
                new Case(OfficialDetectionRules.HTTP_ADMIN_CLEARTEXT, "http", "tcp", "medium", 10),
                new Case(OfficialDetectionRules.SMB_EXPOSED, "microsoft-ds", "tcp", "medium", 10),
                new Case(OfficialDetectionRules.MQTT_EXPOSED, "mqtt", "tcp", "medium", 10),
                new Case(OfficialDetectionRules.UPNP_EXPOSED, "upnp", "udp", "medium", 10),
                new Case(OfficialDetectionRules.SNMP_EXPOSED, "snmp", "udp", "medium", 10),
                new Case(OfficialDetectionRules.PRINTER_RAW_EXPOSED, "jetdirect", "tcp", "low", 5),
                new Case(OfficialDetectionRules.UNKNOWN_DEVICE, "unrecognized", "tcp", "low", 5),
                new Case(OfficialDetectionRules.SSH_OPEN, "ssh", "tcp", "info", 0));
        for (Case test : cases) {
            run(test.rule().name() + " positive, negative, nonstandard port and state checks", () -> checkRule(test));
        }
        run("explicit registry contains exactly 15 official codes in catalog order", () -> {
            equal(cases.stream().map(Case::rule).toList(), OfficialDetectionRules.all());
            equal(15, new HashSet<>(OfficialDetectionRules.all()).size());
        });
        run("all database service names", OfficialDetectionRulesTest::databases);
        run("UDP constraints", OfficialDetectionRulesTest::udpConstraints);
        run("HTTP keywords, HTTPS and absent title", OfficialDetectionRulesTest::http);
        run("SMB eligible 445 then 139 then deterministic nonstandard port", OfficialDetectionRulesTest::smb);
        run("UNKNOWN_DEVICE identification and open-port requirements", OfficialDetectionRulesTest::unknown);
        run("outdated list boundaries and vendor suffixes", OfficialDetectionRulesTest::versions);
        run("outdated missing, invalid and unlisted metadata", OfficialDetectionRulesTest::invalidVersions);
        run("outdated findings coexist with service findings", OfficialDetectionRulesTest::coexistence);
        run("protocols distinct and exact duplicates collapse", OfficialDetectionRulesTest::duplicates);
        run("repeatability, stable evidence and input ordering", OfficialDetectionRulesTest::repeatability);
        run("no port-number-only guesses", OfficialDetectionRulesTest::portNumbers);
        run("parser to registered engine integration", OfficialDetectionRulesTest::integration);
        run("MQTT exact mqtt service", () -> mqttXml(1883, "open", "mqtt", null, 1));
        // Brief: MQTT_EXPOSED se decide numai dupa numele de serviciu nmap "mqtt" (fara alias-uri).
        run("mosquitto service name is not the brief's mqtt", () -> mqttXml(1883, "open", "mosquitto", null, 0));
        run("closed mqtt is not exposed", () -> mqttXml(1883, "closed", "mqtt", null, 0));
        run("unrelated service on MQTT port is not MQTT", () -> mqttXml(1883, "open", "http", null, 0));
        run("mqtt on nonstandard port", () -> mqttXml(49123, "open", "mqtt", null, 1));
        run("mqtt service with Mosquitto product produces exactly one finding", () -> mqttXml(1883, "open", "mqtt", "Mosquitto", 1));
        // Real lab capture: Nmap puts the product/version into the service name.
        // The official exact service-name semantics are preserved; no broad normalization.
        run("observed mosquitto version service name is not silently normalized", () ->
                mqttXml(1883, "open", "mosquitto version 1.6.15", null, 0));
        run("filtered and ambiguous mqtt states are not open", () -> {
            mqttXml(1883, "filtered", "mqtt", null, 0);
            mqttXml(1883, "open|filtered", "mqtt", null, 0);
        });
        run("MQTT matching is exact and case-sensitive", () -> {
            for (String name : List.of("not-mqtt", "mqtt-proxy", "mosquitto-admin", "MQTT", "Mosquitto")) {
                mqttXml(1883, "open", name, null, 0);
            }
        });
        run("Mosquitto product alone is not a service match", () -> mqttXml(1883, "open", "unknown", "Mosquitto", 0));
        System.out.println("Passed " + passed + " official rule test groups (synthetic inputs).");
    }

    /** Synthetic XML for the reported lab case; not a captured or official fixture. */
    private static void mqttXml(int number, String state, String name, String product, int expected) throws Exception {
        Files.createDirectories(Path.of("target"));
        Path xml = Files.createTempFile(Path.of("target"), "synthetic-mqtt-", ".xml");
        try {
            Files.writeString(xml, "<!DOCTYPE nmaprun><nmaprun><host>"
                    + "<address addr='192.0.2.1' addrtype='ipv4'/>"
                    + "<hostnames><hostname name='synthetic-mqtt-host'/></hostnames><ports>"
                    + "<port protocol='tcp' portid='" + number + "'><state state='" + state + "'/>"
                    + "<service name='" + name + "'"
                    + (product == null ? "" : " product='" + product + "' version='1.6.15'")
                    + "/></port></ports></host></nmaprun>");
            Device device = new NmapXmlParser().parse(xml).getFirst();
            equal(name, device.ports().getFirst().service());
            equal(product, device.ports().getFirst().product());
            var engine = OfficialDetectionRules.engine();
            Device analyzed = engine.analyze(device);
            equal(expected, analyzed.findings().size());
            equal(analyzed, engine.analyze(device));
            if (expected == 1) {
                Finding finding = only(analyzed.findings());
                equal("MQTT_EXPOSED", finding.code());
                equal("medium", finding.severity());
                equal(10, finding.points());
                equal(number, finding.port());
                equal("tcp", finding.protocol());
                require(finding.evidence().contains("service=" + name));
            }
        } finally {
            Files.deleteIfExists(xml);
        }
    }

    private static void checkRule(Case test) {
        Port candidate = new Port(42321, test.protocol(), "open", test.service(), null,
                "Router Login", null, "vsftpd", "2.3.4");
        Device input = device(List.of(candidate), test.rule() == OfficialDetectionRules.UNKNOWN_DEVICE);
        Finding result = only(test.rule().evaluate(input));
        equal(test.rule().name(), result.code());
        equal(test.severity(), result.severity());
        equal(test.points(), result.points());
        equal(test.rule() == OfficialDetectionRules.UNKNOWN_DEVICE ? null : 42321, result.port());
        equal(test.rule() == OfficialDetectionRules.UNKNOWN_DEVICE ? null : test.protocol(), result.protocol());
        require(result.evidenceId() != null && !result.evidenceId().isBlank());
        require(result.evidence() != null && !result.evidence().isBlank());
        for (String state : new String[] {"closed", "filtered", "open|filtered", "OPEN", null}) {
            Port blocked = new Port(candidate.port(), candidate.protocol(), state, candidate.service(), null,
                    candidate.httpTitle(), null, candidate.product(), candidate.serviceVersion());
            equal(List.of(), test.rule().evaluate(device(List.of(blocked), true)));
        }
        Port unrelated = new Port(42321, test.protocol(), "open", "not-in-catalog", null);
        equal(List.of(), test.rule().evaluate(device(List.of(unrelated), false)));
        equal(List.of(), test.rule().evaluate(device(List.of(), true)));
    }

    private static void databases() {
        for (String name : List.of("mysql", "postgresql", "redis", "mongodb")) {
            equal(1, OfficialDetectionRules.DB_EXPOSED.evaluate(device(List.of(port(49100, "tcp", name)), false)).size());
        }
        equal(List.of(), OfficialDetectionRules.DB_EXPOSED.evaluate(device(List.of(port(3306, "tcp", null)), false)));
    }

    private static void udpConstraints() {
        for (var rule : List.of(OfficialDetectionRules.UPNP_EXPOSED, OfficialDetectionRules.SNMP_EXPOSED)) {
            String service = rule == OfficialDetectionRules.UPNP_EXPOSED ? "upnp" : "snmp";
            equal(List.of(), rule.evaluate(device(List.of(port(49101, "tcp", service)), false)));
            equal(1, rule.evaluate(device(List.of(port(49101, "udp", service)), false)).size());
        }
    }

    private static void http() {
        for (String keyword : List.of("LOGIN", "AdMiN", "CONFIG", "SETUP", "ROUTER", "SETTINGS")) {
            equal(1, OfficialDetectionRules.HTTP_ADMIN_CLEARTEXT.evaluate(device(List.of(
                    httpPort("http", null, "Welcome to " + keyword)), false)).size());
        }
        for (String tunnel : List.of("ssl", "SSL", "tls", "TLS")) {
            equal(List.of(), OfficialDetectionRules.HTTP_ADMIN_CLEARTEXT.evaluate(device(List.of(
                    httpPort("http", tunnel, "Admin Login")), false)));
        }
        for (String service : List.of("https", "ssl/http", "unrecognized")) {
            equal(List.of(), OfficialDetectionRules.HTTP_ADMIN_CLEARTEXT.evaluate(device(List.of(
                    httpPort(service, null, "Admin Login")), false)));
        }
        for (String title : new String[] {null, "", "Welcome to the home page"}) {
            equal(List.of(), OfficialDetectionRules.HTTP_ADMIN_CLEARTEXT.evaluate(device(List.of(
                    httpPort("http", null, title)), false)));
        }
    }

    private static void smb() {
        var rule = OfficialDetectionRules.SMB_EXPOSED;
        Port standard = port(445, "tcp", "microsoft-ds");
        Port legacy = port(139, "tcp", "netbios-ssn");
        Port other = port(1445, "tcp", "microsoft-ds");
        Port lower = port(1139, "tcp", "netbios-ssn");
        equal(445, only(rule.evaluate(device(List.of(other, legacy, standard, standard), false))).port());
        equal(139, only(rule.evaluate(device(List.of(other, legacy), false))).port());
        equal(1139, only(rule.evaluate(device(List.of(other, lower), false))).port());
        equal(1139, only(rule.evaluate(device(List.of(lower, other), false))).port());
        equal(139, only(rule.evaluate(device(List.of(port(445, "tcp", "http"), legacy), false))).port());
        equal(139, only(rule.evaluate(device(List.of(
                new Port(445, "tcp", "filtered", "microsoft-ds", null), legacy), false))).port());
        equal(List.of(), rule.evaluate(device(List.of(port(445, "tcp", "http")), false)));
    }

    private static void unknown() {
        var rule = OfficialDetectionRules.UNKNOWN_DEVICE;
        List<Port> ports = List.of(port(1111, "tcp", "unrecognized"), port(2222, "udp", "unrecognized"));
        Finding finding = only(rule.evaluate(device(ports, true)));
        equal(null, finding.port());
        equal(null, finding.protocol());
        equal(List.of(), rule.evaluate(device(ports, false)));
        equal(List.of(), rule.evaluate(new Device("192.0.2.1", "host", null, null, null, ports, List.of())));
        equal(List.of(), rule.evaluate(new Device("192.0.2.1", null, "vendor", null, null, ports, List.of())));
        equal(1, rule.evaluate(new Device("192.0.2.1", " ", "", null, null, ports, List.of())).size());
    }

    private static void versions() {
        for (var item : List.of(
                new VersionCase("vsftpd", "2.3.4", true), new VersionCase("vsftpd", "2.3.3", false),
                new VersionCase("vsftpd", "2.3.5", false), new VersionCase("vsftpd", "2.3.4x", false),
                new VersionCase("OpenSSH", "6.9", true), new VersionCase("OpenSSH", "7.3p1", true),
                new VersionCase("OpenSSH", "7.4", false), new VersionCase("OpenSSH", "7.4p1", false),
                new VersionCase("OpenSSH", "7.10", false), new VersionCase("OpenSSH", "9.0", false),
                new VersionCase("Apache httpd", "1.3.42", true), new VersionCase("Apache httpd", "2.0.65", true),
                new VersionCase("Apache httpd", "2.2.34", true), new VersionCase("Apache httpd", "2.2.34-ubuntu", true),
                new VersionCase("Apache httpd", "2.3.0", false), new VersionCase("Apache httpd", "2.4.0", false),
                new VersionCase("Microsoft IIS", "6.0", true), new VersionCase("Microsoft IIS httpd", "7.5", true),
                new VersionCase("Microsoft IIS", "7.6", false), new VersionCase("Microsoft IIS", "10.0", false),
                new VersionCase("Samba", "2.2.12", true), new VersionCase("Samba smbd", "3.6.25", true),
                new VersionCase("Samba", "3", true), new VersionCase("Samba", "4.0.0", false))) {
            equal(item.outdated(), !OfficialDetectionRules.OUTDATED_SERVICE.evaluate(device(List.of(
                    software(item.product(), item.version())), false)).isEmpty());
        }
    }

    private static void invalidVersions() {
        for (String version : new String[] {null, "", "unknown", "7.x", "7.3.", "-7.3", "7"}) {
            equal(List.of(), OfficialDetectionRules.OUTDATED_SERVICE.evaluate(device(List.of(
                    software("OpenSSH", version)), false)));
        }
        for (String product : new String[] {null, "", "Other", "NotOpenSSH", "Apache Tomcat"}) {
            equal(List.of(), OfficialDetectionRules.OUTDATED_SERVICE.evaluate(device(List.of(
                    software(product, "2.2.0")), false)));
        }
        // Legacy combined text is not treated as structured evidence.
        equal(List.of(), OfficialDetectionRules.OUTDATED_SERVICE.evaluate(device(List.of(
                new Port(21, "tcp", "open", "ftp", "vsftpd 2.3.4")), false)));
        equal(List.of(), OfficialDetectionRules.OUTDATED_SERVICE.evaluate(device(List.of(
                software("OpenSSH", "999999999999999999999.0")), false)));
    }

    private static void coexistence() {
        var result = OfficialDetectionRules.engine().analyze(device(List.of(
                new Port(2121, "tcp", "open", "ftp", null, null, null, "vsftpd", "2.3.4")), false));
        equal(List.of("OUTDATED_SERVICE", "FTP_CLEARTEXT"), result.findings().stream().map(Finding::code).toList());
        equal(List.of(2121, 2121), result.findings().stream().map(Finding::port).toList());
    }

    private static void duplicates() {
        Port tcp = port(2323, "tcp", "telnet");
        Port udp = port(2323, "udp", "telnet");
        var result = OfficialDetectionRules.engine().analyze(device(List.of(tcp, tcp, udp, udp), false));
        equal(2, result.findings().size());
        equal(List.of("tcp", "udp"), result.findings().stream().map(Finding::protocol).toList());
        equal(2, result.findings().stream().map(Finding::evidenceId).distinct().toList().size());
    }

    private static void repeatability() {
        var engine = OfficialDetectionRules.engine();
        List<Port> ports = new ArrayList<>(List.of(port(2323, "tcp", "telnet"), port(22, "tcp", "ssh"),
                httpPort("http", null, "LOGIN"), port(445, "tcp", "microsoft-ds")));
        Device input = device(ports, false);
        var first = engine.analyze(input);
        equal(first, engine.analyze(input));
        equal(first, engine.analyze(first));
        Collections.reverse(ports);
        equal(first.findings(), engine.analyze(device(ports, false)).findings());
        equal(List.of(), input.findings());
        equal(input.ports(), first.ports());
        equal(first.findings().size(), first.findings().stream().map(f ->
                new FindingKey(f.code(), f.port(), f.protocol())).distinct().toList().size());
    }

    private static void portNumbers() {
        List<Port> ports = List.of(21, 22, 23, 80, 139, 161, 445, 554, 1883, 1900, 3306, 3389, 5900, 9100)
                .stream().map(number -> port(number, "tcp", "unrecognized")).toList();
        equal(List.of(), OfficialDetectionRules.engine().analyze(device(ports, false)).findings());
    }

    private static void integration() throws Exception {
        Files.createDirectories(Path.of("target"));
        Path xml = Files.createTempFile(Path.of("target"), "synthetic-rule-test-", ".xml");
        try {
            Files.writeString(xml, """
                    <!DOCTYPE nmaprun><nmaprun><host>
                      <address addrtype="ipv4" addr="192.0.2.1"/>
                      <hostnames><hostname name="known"/></hostnames><ports>
                      <port protocol="tcp" portid="8081"><state state="open"/>
                        <service name="http" product="Apache httpd" version="2.2.34"/>
                        <script id="http-title" output="Router Login"/></port>
                      <port protocol="tcp" portid="8443"><state state="open"/>
                        <service name="http" tunnel="ssl"/>
                        <script id="http-title" output="Admin"/></port>
                      <port protocol="tcp" portid="2323"><state state="filtered"/>
                        <service name="telnet"/></port>
                      </ports></host></nmaprun>
                    """);
            var device = new NmapXmlParser().parse(xml).getFirst();
            equal(List.of("OUTDATED_SERVICE", "HTTP_ADMIN_CLEARTEXT"), OfficialDetectionRules.engine()
                    .analyze(device).findings().stream().map(Finding::code).toList());
        } finally {
            Files.deleteIfExists(xml);
        }
    }

    private static Port software(String product, String version) {
        return new Port(49123, "tcp", "open", "unrecognized", null, null, null, product, version);
    }

    private static Port httpPort(String service, String tunnel, String title) {
        return new Port(8081, "tcp", "open", service, null, title, tunnel, null, null);
    }

    private static Port port(int number, String protocol, String service) {
        return new Port(number, protocol, "open", service, null);
    }

    private static Device device(List<Port> ports, boolean unknown) {
        return new Device("192.0.2.1", unknown ? null : "known-host", null, null, null, ports, List.of());
    }

    private static Finding only(List<Finding> findings) {
        equal(1, findings.size());
        return findings.getFirst();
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

    private static void run(String name, CheckedRunnable test) throws Exception {
        test.run();
        passed++;
        System.out.println("PASS: " + name);
    }

    private record Case(OfficialDetectionRules rule, String service, String protocol, String severity, int points) { }
    private record VersionCase(String product, String version, boolean outdated) { }

    @FunctionalInterface
    private interface CheckedRunnable {
        void run() throws Exception;
    }
}
