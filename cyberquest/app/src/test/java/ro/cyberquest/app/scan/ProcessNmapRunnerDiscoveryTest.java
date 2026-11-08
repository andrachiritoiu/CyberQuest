package ro.cyberquest.app.scan;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.NmapXmlParser;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import ro.cyberquest.engine.guard.NetworkContext;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Host discovery in the live runner, with a fake process runner: no network, no real Nmap. */
@ExtendWith(OutputCaptureExtension.class)
class ProcessNmapRunnerDiscoveryTest {

    private static final NetworkContext HOTSPOT =
            new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), "devspark");
    private static final String MAC = "72:22:FE:FB:14:64";

    @TempDir
    Path outputDir;

    // ---------------------------------------------------------------- fake nmap

    /** Kinds of commands the runner may issue. */
    enum Kind { DISCOVERY, TCP, UDP, TCP_EXTRA, UDP_EXTRA }

    /** Writes the XML a real Nmap would write for each command kind; records every command. */
    static final class FakeNmap implements ProcessRunner {
        final List<List<String>> commands = new ArrayList<>();
        final List<Path> outputs = new ArrayList<>();
        final Map<Kind, Function<List<String>, String>> xml = new LinkedHashMap<>();
        final Map<Kind, ProcessResult> forced = new LinkedHashMap<>();

        static Kind kind(List<String> command) {
            boolean pn = command.contains("-Pn");
            if (command.contains("-sn")) return Kind.DISCOVERY;
            if (command.contains("-sU")) return pn ? Kind.UDP_EXTRA : Kind.UDP;
            return pn ? Kind.TCP_EXTRA : Kind.TCP;
        }

        static List<String> targets(List<String> command) {
            int ox = command.indexOf("-oX");
            return command.subList(ox + 2, command.size());
        }

        @Override
        public ProcessResult run(List<String> command, Duration timeout) {
            commands.add(List.copyOf(command));
            Kind kind = kind(command);
            Path output = Path.of(command.get(command.indexOf("-oX") + 1));
            outputs.add(output);
            if (forced.containsKey(kind)) {
                return forced.get(kind);
            }
            try {
                Files.writeString(output, xml.getOrDefault(kind, c -> nmaprun()).apply(command), StandardCharsets.UTF_8);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            return ProcessResult.ok("ok");
        }

        List<Kind> kinds() {
            return commands.stream().map(FakeNmap::kind).toList();
        }
    }

    static String nmaprun(String... hosts) {
        return "<?xml version=\"1.0\"?><nmaprun scanner=\"nmap\" args=\"nmap\" version=\"7.80\">"
                + String.join("", hosts) + "</nmaprun>";
    }

    static String host(String ip, String ports) {
        return "<host><status state=\"up\" reason=\"arp-response\"/><address addr=\"" + ip + "\" addrtype=\"ipv4\"/>"
                + "<ports>" + ports + "</ports></host>";
    }

    static String arpHost(String ip) {
        return "<host><status state=\"up\" reason=\"arp-response\"/><address addr=\"" + ip + "\" addrtype=\"ipv4\"/>"
                + "<address addr=\"" + MAC + "\" addrtype=\"mac\"/></host>";
    }

    static String tcpPort(int port, String service) {
        return "<port protocol=\"tcp\" portid=\"" + port + "\"><state state=\"open\"/><service name=\"" + service + "\"/></port>";
    }

    static String udpPort(int port, String state, String service) {
        return "<port protocol=\"udp\" portid=\"" + port + "\"><state state=\"" + state + "\"/><service name=\"" + service + "\"/></port>";
    }

    private ProcessNmapRunner runner(FakeNmap fake, boolean discovery) {
        return new ProcessNmapRunner(fake, new NmapXmlMerger(), "nmap", 30, 20, outputDir.toString(),
                true, discovery, 15);
    }

    private static List<String> deviceIps(NmapScanResult result) throws Exception {
        return new NmapXmlParser().parse(result.xmlFile()).stream().map(Device::ip).toList();
    }

    private static List<String> hostOrder(Path xml) throws Exception {
        var factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", false);
        NodeList hosts = factory.newDocumentBuilder().parse(xml.toFile()).getElementsByTagName("host");
        List<String> ips = new ArrayList<>();
        for (int i = 0; i < hosts.getLength(); i++) {
            NodeList addresses = ((Element) hosts.item(i)).getElementsByTagName("address");
            for (int j = 0; j < addresses.getLength(); j++) {
                Element a = (Element) addresses.item(j);
                if ("ipv4".equals(a.getAttribute("addrtype"))) ips.add(a.getAttribute("addr"));
            }
        }
        return ips;
    }

    // ---------------------------------------------------------------- tests

    @Test
    void hostFoundOnlyByDiscoveryAppearsInTheResult() throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> nmaprun(arpHost("192.168.1.1"), arpHost("192.168.1.5"), arpHost("192.168.1.9")));
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));
        // The supplementary TCP pass reaches .5 only; .9 stays silent there.
        fake.xml.put(Kind.TCP_EXTRA, c -> nmaprun(host("192.168.1.5", tcpPort(62078, "tcpwrapped"))));
        fake.forced.put(Kind.UDP_EXTRA, ProcessResult.failed(1, "udp extra failed"));

        NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of("192.168.1.1", "192.168.1.5", "192.168.1.9"), deviceIps(result));
        Device phone = new NmapXmlParser().parse(result.xmlFile()).stream()
                .filter(d -> d.ip().equals("192.168.1.5")).findFirst().orElseThrow();
        assertEquals(62078, phone.ports().get(0).port());
        assertEquals("ok", result.discovery().status());
        assertEquals(3, result.discovery().hostsFound());
        assertEquals(2, result.discovery().hostsAdded());
        assertTrue(result.discovery().warnings().stream().anyMatch(w -> w.startsWith("UDP pass for 2 host(s)")),
                result.discovery().warnings().toString());
    }

    @Test
    void officialPassesStayUnchangedAndSupplementaryPassesOnlyTargetMissingHosts() {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> nmaprun(arpHost("192.168.1.1"), arpHost("192.168.1.5")));
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));
        fake.xml.put(Kind.TCP_EXTRA, c -> nmaprun(host("192.168.1.5", tcpPort(22, "ssh"))));
        fake.xml.put(Kind.UDP_EXTRA, c -> nmaprun(host("192.168.1.5", udpPort(5353, "open|filtered", "zeroconf"))));

        runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of(Kind.DISCOVERY, Kind.TCP, Kind.UDP, Kind.TCP_EXTRA, Kind.UDP_EXTRA), fake.kinds());
        List<String> discovery = fake.commands.get(0);
        assertTrue(discovery.containsAll(List.of("-sn", "-PR", "-n")));
        int rate = Integer.parseInt(discovery.get(discovery.indexOf("--max-rate") + 1));
        assertTrue(rate < 100, "discovery rate must stay below 100 packets/s");
        assertEquals("192.168.1.0/24", discovery.get(discovery.size() - 1));
        for (int i : new int[] {1, 2}) {
            List<String> pass = fake.commands.get(i);
            assertFalse(pass.contains("-Pn"));
            assertTrue(pass.contains("-sV"));
            assertEquals(List.of("192.168.1.0/24"), FakeNmap.targets(pass));
        }
        assertTrue(fake.commands.get(1).containsAll(List.of("-sS", "--top-ports", "1000", "--max-rate", "100")));
        assertTrue(fake.commands.get(2).containsAll(List.of("-sU", "-p", "U:53,123,161,1900,5353", "--max-rate", "100")));
        assertEquals(List.of("192.168.1.5"), FakeNmap.targets(fake.commands.get(3)));
        assertEquals(List.of("192.168.1.5"), FakeNmap.targets(fake.commands.get(4)));
    }

    @Test
    void hostFoundOnlyByTcpOrOnlyByUdpAppears() throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> nmaprun(arpHost("192.168.1.1")));
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain")), host("192.168.1.20", tcpPort(22, "ssh"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain")),
                host("192.168.1.30", udpPort(161, "open", "snmp"))));

        NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of("192.168.1.1", "192.168.1.20", "192.168.1.30"), deviceIps(result));
        assertEquals(List.of(Kind.DISCOVERY, Kind.TCP, Kind.UDP), fake.kinds(), "nothing to supplement");
        assertEquals(0, result.discovery().hostsAdded());
    }

    @Test
    void failedOrTimedOutDiscoveryKeepsTheScanGoingWithAWarning(CapturedOutput output) throws Exception {
        for (ProcessResult failure : List.of(ProcessResult.failed(1, "pcap error"), ProcessResult.timedOut("slow"))) {
            FakeNmap fake = new FakeNmap();
            fake.forced.put(Kind.DISCOVERY, failure);
            fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
            fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));

            NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

            assertEquals(List.of("192.168.1.1"), deviceIps(result));
            assertEquals(List.of(Kind.DISCOVERY, Kind.TCP, Kind.UDP), fake.kinds());
            assertEquals("failed", result.discovery().status());
            assertEquals(1, result.discovery().warnings().size());
            assertTrue(result.discovery().warnings().get(0).startsWith("Host discovery did not complete"));
        }
        assertTrue(output.getAll().contains("Host discovery did not complete"));
    }

    @Test
    void invalidDiscoveryXmlIsAWarningNotAFailure() throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> "not xml");
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));

        NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of("192.168.1.1"), deviceIps(result));
        assertEquals("failed", result.discovery().status());
    }

    @Test
    void disabledDiscoveryIsThePreviousBehaviour() throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));

        NmapScanResult result = runner(fake, false).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of(Kind.TCP, Kind.UDP), fake.kinds());
        assertFalse(fake.commands.stream().anyMatch(c -> c.contains("-sn") || c.contains("-Pn")));
        assertEquals("disabled", result.discovery().status());
        assertEquals(List.of("192.168.1.1"), deviceIps(result));
    }

    @Test
    void hostOrderIsDeterministicRegardlessOfNmapOutputOrder() throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> nmaprun(arpHost("192.168.1.100"), arpHost("192.168.1.3"),
                arpHost("192.168.1.20"), arpHost("192.168.1.7")));
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.20", tcpPort(22, "ssh")), host("192.168.1.3", tcpPort(80, "http")),
                host("192.168.1.100", tcpPort(443, "https"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.7", udpPort(53, "open", "domain")),
                host("192.168.1.3", udpPort(161, "closed", "snmp"))));
        fake.xml.put(Kind.TCP_EXTRA, c -> nmaprun(host("192.168.1.7", tcpPort(8080, "http-proxy"))));
        fake.xml.put(Kind.UDP_EXTRA, c -> nmaprun(host("192.168.1.20", udpPort(5353, "open|filtered", "zeroconf")),
                host("192.168.1.100", udpPort(1900, "open", "upnp"))));

        NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of("192.168.1.3", "192.168.1.7", "192.168.1.20", "192.168.1.100"), hostOrder(result.xmlFile()));
    }

    @Test
    void scopeGuardRefusesBeforeAnyStage() {
        FakeNmap fake = new FakeNmap();
        NetworkContext narrowed = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of("192.168.1.0/28"), "devspark");

        var outsideAllowlist = assertThrows(NmapScanException.class,
                () -> runner(fake, true).scan("192.168.1.100", narrowed, true));
        assertEquals("OUT_OF_SCOPE", outsideAllowlist.decision().code().name());
        var publicIp = assertThrows(NmapScanException.class, () -> runner(fake, true).scan("8.8.8.8", HOTSPOT, true));
        assertEquals("PUBLIC_IP", publicIp.decision().code().name());
        var noConfirm = assertThrows(NmapScanException.class,
                () -> runner(fake, true).scan("192.168.1.5", HOTSPOT, false));
        assertEquals("CONFIRM_REQUIRED", noConfirm.decision().code().name());
        assertTrue(fake.commands.isEmpty(), "no discovery or scan command may run after a refusal");
    }

    @Test
    void discoveredAddressesOutsideTheValidatedScopeAreIgnored() throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> nmaprun(arpHost("192.168.1.5"), arpHost("10.0.0.5")));
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));
        fake.xml.put(Kind.TCP_EXTRA, c -> nmaprun(host("192.168.1.5", tcpPort(22, "ssh"))));
        fake.xml.put(Kind.UDP_EXTRA, c -> nmaprun());

        NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        assertEquals(List.of("192.168.1.1", "192.168.1.5"), deviceIps(result));
        assertFalse(fake.commands.stream().anyMatch(c -> c.contains("10.0.0.5")), "out-of-scope address scanned");
        assertTrue(result.discovery().warnings().stream().anyMatch(w -> w.contains("outside the validated scope")));
    }

    @Test
    void temporaryFilesAreDeletedAndLogsHaveNoAddresses(CapturedOutput output) throws Exception {
        FakeNmap fake = new FakeNmap();
        fake.xml.put(Kind.DISCOVERY, c -> nmaprun(arpHost("192.168.1.1"), arpHost("192.168.1.5")));
        fake.xml.put(Kind.TCP, c -> nmaprun(host("192.168.1.1", tcpPort(53, "domain"))));
        fake.xml.put(Kind.UDP, c -> nmaprun(host("192.168.1.1", udpPort(53, "open", "domain"))));
        fake.forced.put(Kind.TCP_EXTRA, ProcessResult.timedOut("slow"));
        fake.forced.put(Kind.UDP_EXTRA, ProcessResult.failed(2, "denied"));

        NmapScanResult result = runner(fake, true).scan("192.168.1.0/24", HOTSPOT, true);

        for (Path temporary : fake.outputs) {
            assertFalse(Files.exists(temporary), "temporary report left behind: " + temporary.getFileName());
            assertFalse(Files.exists(temporary.getParent()), "temporary directory left behind");
        }
        assertTrue(Files.exists(result.xmlFile()));
        assertEquals(List.of("192.168.1.1", "192.168.1.5"), deviceIps(result), "kept through the discovery report");
        String logs = output.getAll();
        assertFalse(logs.contains("192.168.1.5") || logs.contains("192.168.1.1"), "address in log");
        assertFalse(logs.contains(MAC), "MAC in log");
        assertTrue(logs.contains("found only by discovery did not complete"), logs);
    }
}
