package com.cyberquest.engine.batch;

import com.cyberquest.engine.CyberQuestCli;
import com.cyberquest.engine.Device;
import com.cyberquest.engine.Port;
import com.cyberquest.engine.analysis.NetworkScorer;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/** Synthetic local examples only; these are not official validation fixtures. */
public final class BatchAnalysisTest {
    private static int passed;
    private static int skipped;

    public static void main(String[] args) throws Exception {
        Files.createDirectories(Path.of("target"));
        run("score sums every device and retains SSH zero points", BatchAnalysisTest::scoring);
        run("score clamps at zero", BatchAnalysisTest::clamping);
        run("different findings on one port both count", BatchAnalysisTest::samePort);
        run("closed and filtered ports do not reduce score", BatchAnalysisTest::states);
        run("exact official CSV headers and values", BatchAnalysisTest::exactCsv);
        run("UNKNOWN_DEVICE has empty CSV port", BatchAnalysisTest::unknown);
        run("malformed XML emits ERROR and batch continues", BatchAnalysisTest::malformed);
        run("unreadable XML entry emits ERROR", BatchAnalysisTest::unreadable);
        run("empty input directory emits headers only", BatchAnalysisTest::empty);
        run("CSV escapes comma, quote, CR, LF and Unicode filenames", BatchAnalysisTest::escaping);
        run("stable file, numeric IP and numeric port ordering", BatchAnalysisTest::ordering);
        run("repeated CLI exports are byte-identical", BatchAnalysisTest::repeatability);
        run("input directory selection is nonrecursive and XML-only", BatchAnalysisTest::selection);
        run("existing output symlink and hard link cannot overwrite XML", BatchAnalysisTest::links);
        run("input and output directories may be identical", BatchAnalysisTest::sameDirectory);
        run("CLI reports usage and fatal path errors", BatchAnalysisTest::cliErrors);
        run("synthetic end-to-end XML to official CSV", BatchAnalysisTest::endToEnd);
        run("protocol-distinct findings retain separate official rows", BatchAnalysisTest::protocolRows);
        System.out.println("Passed " + passed + " batch/scoring/CSV test groups (synthetic inputs), skipped " + skipped + ".");
    }

    private static void scoring(Path root) {
        var engine = OfficialDetectionRules.engine();
        Device first = engine.analyze(device("192.0.2.1", List.of(port(23, "open", "telnet"), port(22, "open", "ssh"))));
        Device second = engine.analyze(device("192.0.2.2", List.of(port(21, "open", "ftp"))));
        equal(70, NetworkScorer.score(List.of(first, second)));
        equal(100, NetworkScorer.score(List.of()));
        equal(100, NetworkScorer.score(List.of(engine.analyze(device("192.0.2.3", List.of(port(22, "open", "ssh")))))));
    }

    private static void clamping(Path root) {
        List<Port> ports = new ArrayList<>();
        for (int number = 2000; number < 2006; number++) {
            ports.add(port(number, "open", "telnet"));
        }
        equal(0, NetworkScorer.score(List.of(OfficialDetectionRules.engine().analyze(device("192.0.2.1", ports)))));
        equal(0, NetworkScorer.score(List.of(OfficialDetectionRules.engine().analyze(device("192.0.2.1", ports.subList(0, 5))))));
    }

    private static void samePort(Path root) {
        var result = OfficialDetectionRules.engine().analyze(device("192.0.2.1", List.of(
                new Port(2121, "tcp", "open", "ftp", null, null, null, "vsftpd", "2.3.4"))));
        equal(2, result.findings().size());
        equal(70, NetworkScorer.score(List.of(result)));
    }

    private static void states(Path root) {
        var result = OfficialDetectionRules.engine().analyze(device("192.0.2.1", List.of(
                port(23, "filtered", "telnet"), port(21, "closed", "ftp"), port(2323, "open|filtered", "telnet"))));
        equal(List.of(), result.findings());
        equal(100, NetworkScorer.score(List.of(result)));
    }

    private static void exactCsv(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("scan.xml"), scan(host("192.0.2.1", true, portXml(2323, "open", "telnet"))));
        export(input, root.resolve("out"));
        equal("file,ip,port,finding_code,severity\nscan.xml,192.0.2.1,2323,TELNET_OPEN,high\n", findings(root));
        equal("file,network_score\nscan.xml,80\n", scores(root));
    }

    private static void unknown(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("unknown.xml"), scan(host("2001:db8::1", false, portXml(6000, "open", "unrecognized"))));
        export(input, root.resolve("out"));
        equal("file,ip,port,finding_code,severity\nunknown.xml,2001:db8::1,,UNKNOWN_DEVICE,low\n", findings(root));
        equal("file,network_score\nunknown.xml,95\n", scores(root));
    }

    private static void malformed(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("a-broken.xml"), "<nmaprun><host>");
        Files.writeString(input.resolve("z-good.xml"), scan(host("192.0.2.1", true, portXml(23, "open", "telnet"))));
        var results = new BatchAnalyzer().analyze(input);
        equal(2, results.size());
        equal(null, results.getFirst().networkScore());
        equal(List.of(), results.getFirst().devices());
        require(results.getFirst().error() != null);
        new OfficialCsvExporter().write(results, root.resolve("out"));
        equal("file,network_score\na-broken.xml,ERROR\nz-good.xml,80\n", scores(root));
        equal("file,ip,port,finding_code,severity\nz-good.xml,192.0.2.1,23,TELNET_OPEN,high\n", findings(root));
    }

    private static void unreadable(Path root) throws Exception {
        Path input = input(root);
        symlinkOrSkip(input.resolve("missing.xml"), input.resolve("does-not-exist"));
        Files.writeString(input.resolve("valid.xml"), "<nmaprun/>");
        export(input, root.resolve("out"));
        equal("file,network_score\nmissing.xml,ERROR\nvalid.xml,100\n", scores(root));
        equal("file,ip,port,finding_code,severity\n", findings(root));
    }

    private static void empty(Path root) throws Exception {
        export(input(root), root.resolve("out"));
        equal("file,ip,port,finding_code,severity\n", findings(root));
        equal("file,network_score\n", scores(root));
    }

    private static void escaping(Path root) throws Exception {
        Path input = input(root);
        String name = "a,\"șcan\r\nname.xml";
        String quoted = "\"a,\"\"șcan\r\nname.xml\"";
        try {
            Files.writeString(input.resolve(name), scan(host("192.0.2.1", true, portXml(21, "open", "ftp"))));
        } catch (java.nio.file.InvalidPathException | java.io.IOException windowsForbidsName) {
            // Windows nu permite " CR LF in nume de fisier; pastram virgula si diacriticele.
            name = "a,șcan name.xml";
            quoted = "\"a,șcan name.xml\"";
            Files.writeString(input.resolve(name), scan(host("192.0.2.1", true, portXml(21, "open", "ftp"))));
        }
        export(input, root.resolve("out"));
        equal("file,ip,port,finding_code,severity\n" + quoted + ",192.0.2.1,21,FTP_CLEARTEXT,medium\n", findings(root));
        equal("file,network_score\n" + quoted + ",90\n", scores(root));
    }

    private static void ordering(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("z.xml"), scan(host("192.0.2.2", true, portXml(23, "open", "telnet"))));
        Files.writeString(input.resolve("a.xml"), scan(
                host("192.0.2.2", true, portXml(100, "open", "telnet") + portXml(9, "open", "telnet"))
                + host("192.0.2.10", true, portXml(23, "open", "telnet"))
                + host("192.0.2.1", true, portXml(23, "open", "telnet"))));
        var results = new ArrayList<>(new BatchAnalyzer().analyze(input));
        Collections.reverse(results);
        new OfficialCsvExporter().write(results, root.resolve("out"));
        equal("file,ip,port,finding_code,severity\n"
                + "a.xml,192.0.2.1,23,TELNET_OPEN,high\n"
                + "a.xml,192.0.2.2,9,TELNET_OPEN,high\n"
                + "a.xml,192.0.2.2,100,TELNET_OPEN,high\n"
                + "a.xml,192.0.2.10,23,TELNET_OPEN,high\n"
                + "z.xml,192.0.2.2,23,TELNET_OPEN,high\n", findings(root));
        equal("file,network_score\na.xml,20\nz.xml,80\n", scores(root));
    }

    private static void repeatability(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("scan.xml"), scan(host("192.0.2.1", true, portXml(23, "open", "telnet"))));
        Files.writeString(input.resolve("broken.xml"), "not XML");
        equal(0, cli(input, root.resolve("out")));
        String findings = findings(root);
        String scores = scores(root);
        equal(0, cli(input, root.resolve("out")));
        equal(findings, findings(root));
        equal(scores, scores(root));
    }

    private static void selection(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("scan.XML"), "<nmaprun/>");
        Files.writeString(input.resolve("ignore.txt"), "not XML");
        Files.createDirectory(input.resolve("directory.xml"));
        Files.writeString(input.resolve("directory.xml/nested.xml"), "<nmaprun/>");
        equal(List.of("scan.XML"), new BatchAnalyzer().analyze(input).stream().map(BatchAnalyzer.Result::file).toList());
    }

    private static void links(Path root) throws Exception {
        Path input = input(root);
        String xml = scan(host("192.0.2.1", true, portXml(23, "open", "telnet")));
        Path source = input.resolve("original.xml");
        Files.writeString(source, xml);
        Path output = Files.createDirectory(root.resolve("out"));
        symlinkOrSkip(output.resolve("findings.csv"), source);
        Files.createLink(output.resolve("scores.csv"), source);
        export(input, output);
        equal(xml, Files.readString(source));
        require(!Files.isSymbolicLink(output.resolve("findings.csv")));
        require(!Files.isSameFile(source, output.resolve("scores.csv")));
    }

    private static void sameDirectory(Path root) throws Exception {
        Path input = input(root);
        String xml = "<nmaprun/>";
        Files.writeString(input.resolve("scan.xml"), xml);
        equal(0, cli(input, input));
        equal(0, cli(input, input));
        equal(xml, Files.readString(input.resolve("scan.xml")));
        equal("file,network_score\nscan.xml,100\n", Files.readString(input.resolve("scores.csv")));
    }

    private static void cliErrors(Path root) throws Exception {
        try (var output = new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8)) {
            equal(2, CyberQuestCli.run(new String[0], output, output));
            equal(1, CyberQuestCli.run(new String[] {root.resolve("missing").toString(), root.resolve("out").toString()}, output, output));
            Path input = input(root);
            Path blocked = root.resolve("blocked");
            Files.writeString(blocked, "existing output file");
            equal(1, CyberQuestCli.run(new String[] {input.toString(), blocked.toString()}, output, output));
        }
    }

    private static void endToEnd(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("synthetic.xml"), "<!DOCTYPE nmaprun>" + scan(
                host("192.0.2.1", true, """
                        <port protocol="tcp" portid="2121"><state state="open"/>
                          <service name="ftp" product="vsftpd" version="2.3.4"/></port>
                        <port protocol="tcp" portid="22"><state state="open"/><service name="ssh"/></port>
                        <port protocol="tcp" portid="8081"><state state="open"/><service name="http"/>
                          <script id="http-title" output="Router Login"/></port>
                        <port protocol="tcp" portid="8443"><state state="open"/><service name="http" tunnel="ssl"/>
                          <script id="http-title" output="Admin"/></port>
                        <port protocol="tcp" portid="2323"><state state="filtered"/><service name="telnet"/></port>
                        """) + host("192.0.2.2", false, portXml(9999, "open", "unrecognized"))));
        Files.writeString(input.resolve("truncated.xml"), "<nmaprun><host>");
        equal(0, cli(input, root.resolve("out")));
        equal("file,ip,port,finding_code,severity\n"
                + "synthetic.xml,192.0.2.1,22,SSH_OPEN,info\n"
                + "synthetic.xml,192.0.2.1,2121,FTP_CLEARTEXT,medium\n"
                + "synthetic.xml,192.0.2.1,2121,OUTDATED_SERVICE,high\n"
                + "synthetic.xml,192.0.2.1,8081,HTTP_ADMIN_CLEARTEXT,medium\n"
                + "synthetic.xml,192.0.2.2,,UNKNOWN_DEVICE,low\n", findings(root));
        equal("file,network_score\nsynthetic.xml,55\ntruncated.xml,ERROR\n", scores(root));
    }

    private static void protocolRows(Path root) throws Exception {
        Path input = input(root);
        Files.writeString(input.resolve("scan.xml"), scan(host("192.0.2.1", true,
                portXml(2323, "open", "telnet")
                + "<port protocol='udp' portid='2323'><state state='open'/><service name='telnet'/></port>")));
        export(input, root.resolve("out"));
        equal("file,ip,port,finding_code,severity\n"
                + "scan.xml,192.0.2.1,2323,TELNET_OPEN,high\n"
                + "scan.xml,192.0.2.1,2323,TELNET_OPEN,high\n", findings(root));
        equal("file,network_score\nscan.xml,60\n", scores(root));
    }

    private static Path input(Path root) throws Exception {
        return Files.createDirectory(root.resolve("input"));
    }

    private static void export(Path input, Path output) throws Exception {
        new OfficialCsvExporter().write(new BatchAnalyzer().analyze(input), output);
    }

    private static int cli(Path input, Path output) {
        try (var stdout = new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8);
             var stderr = new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8)) {
            return CyberQuestCli.run(new String[] {input.toString(), output.toString()}, stdout, stderr);
        }
    }

    private static String findings(Path root) throws Exception {
        return Files.readString(root.resolve("out/findings.csv"));
    }

    private static String scores(Path root) throws Exception {
        return Files.readString(root.resolve("out/scores.csv"));
    }

    private static String scan(String hosts) {
        return "<nmaprun>" + hosts + "</nmaprun>";
    }

    private static String host(String ip, boolean identified, String ports) {
        return "<host><address addrtype='" + (ip.contains(":") ? "ipv6" : "ipv4") + "' addr='" + ip + "'/>"
                + (identified ? "<hostnames><hostname name='known'/></hostnames>" : "")
                + "<ports>" + ports + "</ports></host>";
    }

    private static String portXml(int number, String state, String service) {
        return "<port protocol='tcp' portid='" + number + "'><state state='" + state
                + "'/><service name='" + service + "'/></port>";
    }

    private static Device device(String ip, List<Port> ports) {
        return new Device(ip, "known", null, null, null, ports, List.of());
    }

    private static Port port(int number, String state, String service) {
        return new Port(number, "tcp", state, service, null);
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
        Path root = Files.createTempDirectory(Path.of("target"), "synthetic-b4-").toAbsolutePath();
        try {
            test.run(root);
            passed++;
            System.out.println("PASS: " + name);
        } catch (Skip skip) {
            skipped++;
            System.out.println("SKIP: " + name + " (" + skip.getMessage() + ")");
        } finally {
            // Delete only this test's generated directory, never repository inputs.
            try (var entries = Files.walk(root)) {
                for (Path entry : entries.sorted(Comparator.reverseOrder()).toList()) {
                    Files.delete(entry);
                }
            }
        }
    }

    /** Pe Windows, symlink-urile cer drepturi de administrator sau Developer Mode. */
    private static void symlinkOrSkip(Path link, Path target) throws Exception {
        try {
            Files.createSymbolicLink(link, target);
        } catch (UnsupportedOperationException | java.nio.file.FileSystemException e) {
            throw new Skip("symlink-uri indisponibile pe acest sistem");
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
