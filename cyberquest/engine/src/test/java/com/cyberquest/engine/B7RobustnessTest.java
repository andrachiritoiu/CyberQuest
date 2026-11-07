package com.cyberquest.engine;

import com.cyberquest.engine.analysis.DeviceClassifier;
import com.cyberquest.engine.analysis.NetworkScorer;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import com.cyberquest.engine.analysis.RiskPrioritizer;
import com.cyberquest.engine.batch.BatchAnalyzer;
import com.cyberquest.engine.batch.OfficialCsvExporter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.concurrent.TimeUnit;

/** Synthetic B7 regressions; never substitutes for official V1–V7 validation. */
public final class B7RobustnessTest {
    private static int passed;
    private static int skipped;

    public static void main(String[] args) throws Exception {
        Files.createDirectories(Path.of("target"));
        run("empty scans and hosts without open ports", B7RobustnessTest::emptyAndClosed);
        run("missing IP and hostname without invented metadata", B7RobustnessTest::missingIdentity);
        run("blank service, version, title and metadata", B7RobustnessTest::blankMetadata);
        run("identical duplicate ports do not double-score", B7RobustnessTest::duplicatePorts);
        run("conflicting duplicate ports fail explicitly", B7RobustnessTest::conflictingPorts);
        run("duplicate hosts retain current one-entry-per-host behavior", B7RobustnessTest::duplicateHosts);
        run("IPv4/IPv6 and equal-risk ordering through XML", B7RobustnessTest::addresses);
        run("zero-byte, whitespace, truncated and non-XML inputs", B7RobustnessTest::malformed);
        run("invalid byte encoding is a controlled parse error", B7RobustnessTest::encoding);
        run("unsafe declarations and XXE inside title attributes", B7RobustnessTest::unsafeXml);
        run("well-formed XML exactly at 10 MiB is accepted", B7RobustnessTest::sizeBoundary);
        run("well-formed XML one byte over 10 MiB is rejected", B7RobustnessTest::oversized);
        run("HTTP title capitalization, missing title, HTTPS and nonstandard ports", B7RobustnessTest::http);
        run("multiple vulnerabilities on one port survive export", B7RobustnessTest::multipleFindings);
        run("20,000 real rule findings and zero clamping", B7RobustnessTest::manyFindings);
        run("score arithmetic exceeds signed-int sum without overflow", B7RobustnessTest::scoreOverflow);
        run("mixed good, bad, oversized and empty scans continue", B7RobustnessTest::mixedBatch);
        run("locale-independent findings, types and CSV bytes", B7RobustnessTest::locale);
        run("CSV quoting for individual special filename characters", B7RobustnessTest::csvCharacters);
        run("classification conflict does not affect findings or scores", B7RobustnessTest::classification);
        run("port-number boundaries and missing required port ID", B7RobustnessTest::portBoundaries);
        run("regular file symlinks work; directories are rejected", B7RobustnessTest::fileKinds);
        if (Files.isExecutable(Path.of("/usr/bin/mkfifo"))) {
            run("XML-named FIFO cannot block the batch", B7RobustnessTest::fifo);
        } else {
            skipped++;
            System.out.println("SKIP: FIFO regression requires /usr/bin/mkfifo (POSIX only).");
        }
        System.out.println("Passed " + passed + " B7 robustness test groups; skipped " + skipped + ".");
    }

    private static void emptyAndClosed(Path root) throws Exception {
        equal(List.of(), parse(root, "<nmaprun/>"));
        var devices = analyzed(root, scan(host("192.0.2.1", "", "")
                + host("192.0.2.2", "", port(23, "tcp", "closed", "telnet")
                + port(3306, "tcp", "filtered", "mysql"))));
        equal(2, devices.size());
        equal(100, NetworkScorer.score(devices));
        require(devices.stream().allMatch(d -> d.findings().isEmpty()));
        require(new RiskPrioritizer().select(devices).isEmpty());
    }

    private static void missingIdentity(Path root) throws Exception {
        String host = "<host><ports>" + port(23, "tcp", "open", "telnet") + "</ports></host>";
        equal(List.of(), parse(root, scan(host)));
        var device = analyzed(root, scan(host("192.0.2.1", "", port(23, "tcp", "open", "telnet")))).getFirst();
        equal(null, device.hostname());
        equal(List.of("TELNET_OPEN", "UNKNOWN_DEVICE"), device.findings().stream().map(Finding::code).toList());
        equal(75, NetworkScorer.score(List.of(device)));
    }

    private static void blankMetadata(Path root) throws Exception {
        var devices = analyzed(root, scan(host("192.0.2.1", "known", """
                <port portid="8081" protocol="tcp"><state state="open"/>
                <service name=" " product=" " version=" " tunnel=" " extrainfo=" "/>
                <script id="http-title" output=" "/></port>
                """)));
        equal(new Port(8081, "tcp", "open", null, null), devices.getFirst().ports().getFirst());
        equal(List.of(), devices.getFirst().findings());
    }

    private static void duplicatePorts(Path root) throws Exception {
        String port = port(2323, "tcp", "open", "telnet");
        var devices = analyzed(root, scan(host("192.0.2.1", "known", port + port)));
        equal(2, devices.getFirst().ports().size());
        equal(1, devices.getFirst().findings().size());
        equal(80, NetworkScorer.score(devices));
    }

    private static void conflictingPorts(Path root) throws Exception {
        String first = "<port portid='8081' protocol='tcp'><state state='open'/><service name='http'/>"
                + "<script id='http-title' output='Admin Login'/></port>";
        var device = parse(root, scan(host("192.0.2.1", "known", first + first.replace("Admin Login", "Router Config")))).getFirst();
        try {
            OfficialDetectionRules.engine().analyze(device);
        } catch (IllegalStateException expected) {
            require(expected.getMessage().contains("Conflicting findings"));
            return;
        }
        throw new AssertionError("Conflicting evidence must not be silently discarded");
    }

    private static void duplicateHosts(Path root) throws Exception {
        // Characterizes the existing policy; does not authorize merging hosts.
        String repeated = host("192.0.2.1", "known", port(23, "tcp", "open", "telnet"));
        var devices = analyzed(root, scan(repeated + repeated));
        equal(2, devices.size());
        equal(devices.get(0), devices.get(1));
        equal(60, NetworkScorer.score(devices));
        equal(new MostDangerous("192.0.2.1", "TELNET_OPEN"), new RiskPrioritizer().select(devices).orElseThrow());
    }

    private static void addresses(Path root) throws Exception {
        var devices = analyzed(root, scan(
                host("2001:db8::10", "known", port(23, "tcp", "open", "telnet"))
                + host("2001:db8::2", "known", port(23, "tcp", "open", "telnet"))
                + host("192.0.2.10", "known", port(23, "tcp", "open", "telnet"))
                + host("192.0.2.2", "known", port(23, "tcp", "open", "telnet"))));
        equal("192.0.2.2", new RiskPrioritizer().select(devices).orElseThrow().ip());
        equal("2001:db8::2", new RiskPrioritizer().select(devices.subList(0, 2)).orElseThrow().ip());
        equal(new RiskPrioritizer().select(devices), new RiskPrioritizer().select(devices.reversed()));
    }

    private static void malformed(Path root) throws Exception {
        for (String xml : List.of("", " \n\t", "not XML", "<nmaprun>", "<nmaprun><host></nmaprun>",
                "<other/>", "<nmaprun/><nmaprun/>", "<nmaprun>" + '\0' + "</nmaprun>")) {
            rejects(root, xml);
        }
    }

    private static void encoding(Path root) throws Exception {
        Path input = root.resolve("invalid-encoding.xml");
        byte[] prefix = "<nmaprun>".getBytes(StandardCharsets.UTF_8);
        byte[] bytes = Arrays.copyOf(prefix, prefix.length + 2);
        bytes[prefix.length] = (byte) 0xC3;
        bytes[prefix.length + 1] = (byte) 0x28;
        Files.write(input, bytes);
        expectParseError(input);
    }

    private static void unsafeXml(Path root) throws Exception {
        Path secret = root.resolve("secret.txt");
        Files.writeString(secret, "SYNTHETIC_SECRET");
        for (String declaration : List.of(
                "<!DOCTYPE nmaprun SYSTEM '" + secret.toUri() + "'>",
                "<!DOCTYPE nmaprun [<!ENTITY secret SYSTEM '" + secret.toUri() + "'>]>",
                "<!DOCTYPE nmaprun [<!ENTITY % remote SYSTEM 'http://127.0.0.1:9/evil'>%remote;]>",
                "<!DOCTYPE nmaprun []>")) {
            rejects(root, declaration + scan(host("192.0.2.1", "known", """
                    <port protocol="tcp" portid="8081"><state state="open"/><service name="http"/>
                    <script id="http-title" output="&secret;"/></port>
                    """)));
        }
        equal("SYNTHETIC_SECRET", Files.readString(secret));
    }

    private static String sizedXml(int size) {
        String prefix = "<nmaprun><!--";
        String suffix = "--></nmaprun>";
        return prefix + "x".repeat(size - prefix.length() - suffix.length()) + suffix;
    }

    private static void sizeBoundary(Path root) throws Exception {
        String xml = sizedXml(NmapXmlParser.MAX_XML_BYTES);
        equal(NmapXmlParser.MAX_XML_BYTES, xml.getBytes(StandardCharsets.UTF_8).length);
        equal(List.of(), parse(root, xml));
    }

    private static void oversized(Path root) throws Exception {
        Path path = root.resolve("oversized.xml");
        Files.writeString(path, sizedXml(NmapXmlParser.MAX_XML_BYTES + 1));
        try {
            new NmapXmlParser().parse(path);
        } catch (NmapParseException expected) {
            require(expected.getMessage().contains("10 MiB"));
            return;
        }
        throw new AssertionError("Size limit must reject a well-formed oversized file");
    }

    private static void http(Path root) throws Exception {
        var devices = analyzed(root, scan(host("192.0.2.1", "known", """
                <port protocol="tcp" portid="8081"><state state="open"/><service name="http"/>
                  <script id="http-title" output="aDmIn LoGiN"/></port>
                <port protocol="tcp" portid="8082"><state state="open"/><service name="http"/></port>
                <port protocol="tcp" portid="8443"><state state="open"/><service name="http" tunnel="ssl"/>
                  <script id="http-title" output="Admin"/></port>
                <port protocol="tcp" portid="9443"><state state="open"/><service name="https"/>
                  <script id="http-title" output="Admin"/></port>
                """)));
        equal(List.of("HTTP_ADMIN_CLEARTEXT"), devices.getFirst().findings().stream().map(Finding::code).toList());
        equal(8081, devices.getFirst().findings().getFirst().port());
        equal(90, NetworkScorer.score(devices));
    }

    private static void multipleFindings(Path root) throws Exception {
        var devices = analyzed(root, scan(host("192.0.2.1", "known", """
                <port protocol="tcp" portid="2121"><state state="open"/>
                  <service name="ftp" product="vsftpd" version="2.3.4"/></port>
                """)));
        equal(2, devices.getFirst().findings().size());
        equal(70, NetworkScorer.score(devices));
        Path output = root.resolve("reports");
        new OfficialCsvExporter().write(List.of(new BatchAnalyzer.Result("synthetic.xml", devices, 70, null)), output);
        equal("file,ip,port,finding_code,severity\n"
                + "synthetic.xml,192.0.2.1,2121,FTP_CLEARTEXT,medium\n"
                + "synthetic.xml,192.0.2.1,2121,OUTDATED_SERVICE,high\n", Files.readString(output.resolve("findings.csv")));
    }

    private static void manyFindings(Path root) throws Exception {
        StringBuilder ports = new StringBuilder();
        for (int number = 1; number <= 20_000; number++) {
            ports.append(port(number, "tcp", "open", "telnet"));
        }
        var devices = analyzed(root, scan(host("192.0.2.1", "known", ports.toString())));
        equal(20_000, devices.getFirst().findings().size());
        equal(0, NetworkScorer.score(devices));
        equal(new MostDangerous("192.0.2.1", "TELNET_OPEN"), new RiskPrioritizer().select(devices).orElseThrow());
        Path output = root.resolve("reports");
        new OfficialCsvExporter().write(List.of(new BatchAnalyzer.Result("large.xml", devices, 0, null)), output);
        try (var lines = Files.lines(output.resolve("findings.csv"))) {
            equal(20_001L, lines.count());
        }
    }

    private static void scoreOverflow(Path root) {
        // Arithmetic-only synthetic points, not new official rule values.
        Finding synthetic = new Finding("TEST_ARITHMETIC", null, null, "high", Integer.MAX_VALUE, "id", "test");
        Device device = new Device("192.0.2.1", null, null, null, null, List.of(), List.of(synthetic, synthetic));
        equal(0, NetworkScorer.score(List.of(device)));
    }

    private static void mixedBatch(Path root) throws Exception {
        Path input = Files.createDirectory(root.resolve("input"));
        Files.writeString(input.resolve("a.xml"), scan(host("192.0.2.1", "known", port(23, "tcp", "open", "telnet"))));
        Files.writeString(input.resolve("b.xml"), "<nmaprun>");
        Files.writeString(input.resolve("c.xml"), sizedXml(NmapXmlParser.MAX_XML_BYTES + 1));
        Files.writeString(input.resolve("d.xml"), "<nmaprun/>");
        var results = new BatchAnalyzer().analyze(input);
        Path output = root.resolve("reports");
        new OfficialCsvExporter().write(results, output);
        equal("file,network_score\na.xml,80\nb.xml,ERROR\nc.xml,ERROR\nd.xml,100\n",
                Files.readString(output.resolve("scores.csv")));
        equal(1, results.stream().flatMap(r -> r.devices().stream()).mapToInt(d -> d.findings().size()).sum());
        byte[] before = Files.readAllBytes(output.resolve("findings.csv"));
        new OfficialCsvExporter().write(new BatchAnalyzer().analyze(input), output);
        require(Arrays.equals(before, Files.readAllBytes(output.resolve("findings.csv"))));
    }

    private static void locale(Path root) throws Exception {
        Locale previous = Locale.getDefault();
        try {
            var english = localeRun(root, Locale.US);
            var turkish = localeRun(root, Locale.forLanguageTag("tr-TR"));
            equal(english, turkish);
        } finally {
            Locale.setDefault(previous);
        }
    }

    private static String localeRun(Path root, Locale locale) throws Exception {
        Locale.setDefault(locale);
        var devices = analyzed(root, scan(host("192.0.2.1", "IPHONE", """
                <port protocol="tcp" portid="8081"><state state="open"/><service name="http"/>
                  <script id="http-title" output="LOGIN"/></port>
                """)));
        equal("phone", devices.getFirst().deviceType());
        Path output = root.resolve("reports");
        new OfficialCsvExporter().write(List.of(new BatchAnalyzer.Result("INPUT.XML", devices, 90, null)), output);
        return Files.readString(output.resolve("findings.csv")) + Files.readString(output.resolve("scores.csv"));
    }

    private static void csvCharacters(Path root) throws Exception {
        for (String filename : List.of("comma,.xml", "quote\".xml", "line\n.xml", "return\r.xml", "șpecial.xml")) {
            Path output = root.resolve("reports");
            var devices = analyzed(root, scan(host("192.0.2.1", "known", port(22, "tcp", "open", "ssh"))));
            new OfficialCsvExporter().write(List.of(new BatchAnalyzer.Result(filename, devices, 100, null)), output);
            String escaped = filename.equals("șpecial.xml") ? filename : "\"" + filename.replace("\"", "\"\"") + "\"";
            equal("file,network_score\n" + escaped + ",100\n", Files.readString(output.resolve("scores.csv")));
            equal("file,ip,port,finding_code,severity\n" + escaped + ",192.0.2.1,22,SSH_OPEN,info\n",
                    Files.readString(output.resolve("findings.csv")));
        }
    }

    private static void classification(Path root) throws Exception {
        var devices = analyzed(root, scan(host("192.0.2.1", "phone", port(554, "tcp", "open", "rtsp"))
                + host("192.0.2.2", "router", port(22, "tcp", "open", "ssh"))));
        equal("unknown", devices.getFirst().deviceType());
        equal("router", devices.get(1).deviceType());
        equal(80, NetworkScorer.score(devices));
        equal("192.0.2.1", new RiskPrioritizer().select(devices).orElseThrow().ip());
        require(new RiskPrioritizer().select(devices.subList(1, 2)).isEmpty());
    }

    private static void portBoundaries(Path root) throws Exception {
        var devices = analyzed(root, scan(host("192.0.2.1", "known",
                port(0, "tcp", "open", "telnet") + port(65535, "udp", "open", "snmp"))));
        equal(2, devices.getFirst().findings().size());
        for (String id : new String[] {"", "-1", "65536", "9999999999999999"}) {
            rejects(root, scan(host("192.0.2.1", "known",
                    "<port protocol='tcp' portid='" + id + "'><state state='open'/></port>")));
        }
        rejects(root, scan(host("192.0.2.1", "known", "<port protocol='tcp'/>")));
    }

    private static void fileKinds(Path root) throws Exception {
        Path target = root.resolve("target.xml");
        Files.writeString(target, "<nmaprun/>");
        Path link = root.resolve("link.xml");
        try {
            Files.createSymbolicLink(link, target);
        } catch (UnsupportedOperationException | java.nio.file.FileSystemException e) {
            throw new Skip("symlink-uri indisponibile pe acest sistem");
        }
        equal(List.of(), new NmapXmlParser().parse(link));
        expectParseError(root);
    }

    private static void fifo(Path root) throws Exception {
        Path input = Files.createDirectory(root.resolve("input"));
        Path fifo = input.resolve("a-pipe.xml");
        Process maker = new ProcessBuilder("/usr/bin/mkfifo", fifo.toString()).start();
        require(maker.waitFor(5, TimeUnit.SECONDS));
        equal(0, maker.exitValue());
        Files.writeString(input.resolve("z-good.xml"), "<nmaprun/>");
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process child = new ProcessBuilder(java, "-cp", System.getProperty("java.class.path"),
                CyberQuestCli.class.getName(), input.toString(), root.resolve("reports").toString())
                .redirectOutput(root.resolve("stdout.txt").toFile())
                .redirectError(root.resolve("stderr.txt").toFile()).start();
        try {
            if (!child.waitFor(10, TimeUnit.SECONDS)) {
                throw new AssertionError("XML-named pipe blocked the batch");
            }
            equal(0, child.exitValue());
            equal("file,network_score\na-pipe.xml,ERROR\nz-good.xml,100\n",
                    Files.readString(root.resolve("reports/scores.csv")));
        } finally {
            if (child.isAlive()) {
                child.destroyForcibly().waitFor();
            }
        }
    }

    private static List<Device> parse(Path root, String xml) throws Exception {
        Path path = root.resolve("synthetic.xml");
        Files.writeString(path, xml);
        return new NmapXmlParser().parse(path);
    }

    private static List<Device> analyzed(Path root, String xml) throws Exception {
        var engine = OfficialDetectionRules.engine();
        var classifier = new DeviceClassifier();
        return parse(root, xml).stream().map(engine::analyze).map(classifier::classify).toList();
    }

    private static void rejects(Path root, String xml) throws Exception {
        Path path = root.resolve("invalid.xml");
        Files.writeString(path, xml);
        expectParseError(path);
    }

    private static void expectParseError(Path path) throws Exception {
        try {
            new NmapXmlParser().parse(path);
        } catch (NmapParseException expected) {
            return;
        }
        throw new AssertionError("Expected controlled parse error for " + path);
    }

    private static String scan(String hosts) {
        return "<nmaprun>" + hosts + "</nmaprun>";
    }

    private static String host(String ip, String hostname, String ports) {
        return "<host><address addrtype='" + (ip.contains(":") ? "ipv6" : "ipv4") + "' addr='" + ip + "'/>"
                + (hostname.isEmpty() ? "" : "<hostnames><hostname name='" + hostname + "'/></hostnames>")
                + "<ports>" + ports + "</ports></host>";
    }

    private static String port(int port, String protocol, String state, String service) {
        return "<port protocol='" + protocol + "' portid='" + port + "'><state state='" + state
                + "'/><service name='" + service + "'/></port>";
    }

    private static void equal(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) {
            throw new AssertionError("Expected " + expected + ", got " + actual);
        }
    }

    private static void require(boolean condition) {
        if (!condition) {
            throw new AssertionError("Condition not satisfied");
        }
    }

    private static void run(String name, Test test) throws Exception {
        Path root = Files.createTempDirectory(Path.of("target"), "synthetic-b7-").toAbsolutePath();
        try {
            test.run(root);
            passed++;
            System.out.println("PASS: " + name);
        } catch (Skip skip) {
            skipped++;
            System.out.println("SKIP: " + name + " (" + skip.getMessage() + ")");
        } finally {
            try (var entries = Files.walk(root)) {
                for (Path path : entries.sorted(Comparator.reverseOrder()).toList()) {
                    Files.delete(path);
                }
            }
        }
    }

    private static final class Skip extends RuntimeException {
        Skip(String message) {
            super(message);
        }
    }

    @FunctionalInterface
    private interface Test {
        void run(Path root) throws Exception;
    }
}
