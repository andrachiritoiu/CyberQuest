package ro.cyberquest.app.scan;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.NmapXmlParser;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import ro.cyberquest.engine.guard.GuardCode;
import ro.cyberquest.engine.guard.NetworkContext;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProcessNmapRunnerTest {

    /** Hotspot-ul echipei: SSID exact "RSH-" + cyberquest.team-name (implicit devspark). */
    private static final NetworkContext HOTSPOT =
            new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), "devspark");
    /** Vechea regula RSH-<numar> nu mai este acceptata. */
    private static final NetworkContext OLD_NUMERIC_SSID =
            new NetworkContext("192.168.1.0/24", "RSH-12", List.of(), "devspark");

    @TempDir
    Path outputDir;

    @Test
    void authorizedScanBuildsExpectedCommandsAndSavesMergedXml() throws Exception {
        Recorder process = Recorder.success();
        NmapScanResult result = runner(process).scan("192.168.1.5", HOTSPOT, true);

        assertEquals("192.168.1.5/32", result.target());
        assertTrue(Files.exists(result.xmlFile()));
        assertEquals(2, process.commands.size());

        List<String> tcp = process.commands.get(0);
        assertEquals("nmap", tcp.get(0));
        assertTrue(tcp.containsAll(List.of(
                "-sS", "-sV", "--version-light", "--top-ports", "1000",
                "--script", "http-title", "--max-rate", "100")));
        assertEquals(tcp.indexOf("-sV") + 1, tcp.indexOf("--version-light"));
        assertFalse(tcp.contains("sh"));
        assertFalse(tcp.contains("bash"));
        assertEquals("192.168.1.5/32", tcp.get(tcp.size() - 1));

        List<String> udp = process.commands.get(1);
        assertTrue(udp.containsAll(List.of(
                "-sU", "-sV", "--version-light",
                "-p", "U:53,123,161,1900,5353", "--max-rate", "100")));
        assertEquals("192.168.1.5/32", udp.get(udp.size() - 1));

        assertEquals(Duration.ofSeconds(30), process.timeouts.get(0));
        assertEquals(Duration.ofSeconds(20), process.timeouts.get(1));

        List<Device> devices = new NmapXmlParser().parse(result.xmlFile());
        Device host = devices.stream()
                .filter(device -> "192.168.1.5".equals(device.ip()))
                .findFirst()
                .orElseThrow();
        assertTrue(host.ports().stream()
                .anyMatch(port -> port.port() == 80 && "tcp".equals(port.protocol())));
        assertTrue(host.ports().stream()
                .anyMatch(port -> port.port() == 1900 && "udp".equals(port.protocol())));
    }

    @Test
    void invalidTargetIsRejectedBeforeAnyProcess() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("not-an-ip", HOTSPOT, true));

        assertEquals(GuardCode.INVALID_TARGET, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void publicTargetIsRejected() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("8.8.8.8", HOTSPOT, true));

        assertEquals(GuardCode.PUBLIC_IP, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void reservedTargetIsRejected() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("127.0.0.1", HOTSPOT, true));

        assertEquals(GuardCode.RESERVED_IP, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void outOfScopeTargetIsRejected() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.2.5", HOTSPOT, true));

        assertEquals(GuardCode.OUT_OF_SCOPE, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void tooLargeNetworkIsRejected() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.0.0/16", HOTSPOT, true));

        assertEquals(GuardCode.TOO_LARGE, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void missingConfirmationIsRejected() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", HOTSPOT, false));

        assertEquals(GuardCode.CONFIRM_REQUIRED, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void oldNumericSsidIsRejected() {
        Recorder process = Recorder.success();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", OLD_NUMERIC_SSID, true));

        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, error.decision().code());
        assertTrue(process.commands.isEmpty());
    }

    @Test
    void tcpFailureIsReportedBeforeUdpStarts() {
        Recorder process = Recorder.tcpFailure();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", HOTSPOT, true));

        assertTrue(error.getMessage().contains("TCP scan failed with exit code 2"));
        assertNull(error.decision());
        assertEquals(1, process.commands.size());
        assertEquals(0, outputFileCount());
    }

    @Test
    void tcpTimeoutIsReported() {
        Recorder process = Recorder.tcpTimeout();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", HOTSPOT, true));

        assertTrue(error.getMessage().contains("TCP scan timed out after 30 seconds"));
        assertNull(error.decision());
        assertEquals(1, process.commands.size());
        assertEquals(0, outputFileCount());
    }

    @Test
    void udpFailureIsReportedAndNoResultIsSaved() {
        Recorder process = Recorder.udpFailure();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", HOTSPOT, true));

        assertTrue(error.getMessage().contains("UDP scan failed with exit code 3"));
        assertNull(error.decision());
        assertEquals(2, process.commands.size());
        assertEquals(0, outputFileCount());
    }

    @Test
    void mergeFailureIsReportedAndNoResultIsSaved() {
        Recorder process = Recorder.invalidXml();
        NmapScanException error = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", HOTSPOT, true));

        assertTrue(error.getMessage().contains("Could not read Nmap XML"));
        assertNull(error.decision());
        assertEquals(2, process.commands.size());
        assertEquals(0, outputFileCount());
    }

    @Test
    void customBinaryAndTimeoutsAreUsed() throws Exception {
        Recorder process = Recorder.success();
        ProcessNmapRunner custom = new ProcessNmapRunner(
                process, new NmapXmlMerger(), "/opt/nmap", 7, 9, outputDir.toString());

        custom.scan("192.168.1.5", HOTSPOT, true);

        assertEquals("/opt/nmap", process.commands.get(0).get(0));
        assertEquals("/opt/nmap", process.commands.get(1).get(0));
        assertEquals(Duration.ofSeconds(7), process.timeouts.get(0));
        assertEquals(Duration.ofSeconds(9), process.timeouts.get(1));
    }

    // ------------------------------------------------------------------ coduri de eroare (Windows)

    private NmapScanException failure(ProcessResult tcp) {
        Recorder process = new Recorder(TCP_XML, UDP_XML, tcp, null);
        NmapScanException e = assertThrows(NmapScanException.class,
                () -> runner(process).scan("192.168.1.5", HOTSPOT, true));
        assertFalse(e.isGuardDenial());
        assertEquals(1, process.commands.size(), "dupa esecul TCP nu mai porneste UDP");
        assertEquals("-sS", process.commands.get(0).get(1), "tipul de scanare nu se schimba");
        return e;
    }

    @Test
    void missingExecutableIsNmapNotFound() {
        for (String javaMessage : List.of(
                "Cannot run program \"nmap\": CreateProcess error=2, The system cannot find the file specified",
                "Cannot run program \"nmap\": error=2, No such file or directory")) {
            NmapScanException e = failure(ProcessResult.failed(-1, javaMessage));
            assertEquals(NmapScanException.NMAP_NOT_FOUND, e.errorCode(), javaMessage);
            assertTrue(e.getMessage().contains("cyberquest.nmap.binary"), e.getMessage());
        }
    }

    @Test
    void missingRawAccessIsNmapPermission() {
        for (String nmapOutput : List.of(
                "You requested a scan type which requires root privileges.\nQUITTING!",
                "dnet: Failed to open device \\Device\\NPF_{00000000-0000-4000-8000-000000000000}\nQUITTING!",
                "pcap_open_live(\\Device\\NPF_Loopback, 128, 0, 1) FAILED. Reported error: Error opening adapter: "
                        + "Access is denied.  (5)\nQUITTING!",
                "WARNING: Could not import all necessary Npcap functions. You may need to upgrade to the latest "
                        + "version from https://npcap.com.")) {
            NmapScanException e = failure(ProcessResult.failed(1, nmapOutput));
            assertEquals(NmapScanException.NMAP_PERMISSION, e.errorCode(), nmapOutput);
            assertTrue(e.getMessage().contains("administrator"), e.getMessage());
        }
    }

    /** Fara Npcap, nmap trece singur la connect() si iese cu 0: nu acceptam in tacere alt tip de scanare. */
    @Test
    void silentFallbackToConnectScanIsRefused() throws Exception {
        NmapScanException e = failure(ProcessResult.ok("WARNING: Could not import all necessary Npcap functions. "
                + "You may need to upgrade to the latest version from https://npcap.com. "
                + "Resorting to connect() mode -- Nmap may not function completely\nNmap done: 1 IP address"));
        assertEquals(NmapScanException.NMAP_PERMISSION, e.errorCode());
        try (Stream<Path> saved = Files.list(outputDir)) {
            assertEquals(0, saved.count(), "nu se salveaza niciun rezultat");
        }
    }

    @Test
    void otherFailuresStayNmapFailed() {
        assertEquals(NmapScanException.NMAP_FAILED, failure(ProcessResult.failed(2, "tcp denied")).errorCode());
        assertEquals(NmapScanException.NMAP_FAILED,
                ProcessNmapRunner.classify(ProcessResult.failed(1, "Failed to resolve \"x\".")));
        assertEquals(NmapScanException.NMAP_FAILED, ProcessNmapRunner.classify(ProcessResult.failed(-1,
                "Cannot run program \"nmap\": CreateProcess error=193, %1 is not a valid Win32 application")));
    }

    @Test
    void tcpVersionLightCanBeTurnedOffWithoutTouchingTheOtherOptions() throws Exception {
        Recorder process = Recorder.success();
        new ProcessNmapRunner(process, new NmapXmlMerger(), "nmap", 30, 20, outputDir.toString(), false)
                .scan("192.168.1.5", HOTSPOT, true);

        List<String> tcp = process.commands.get(0);
        assertFalse(tcp.contains("--version-light"));
        assertTrue(tcp.containsAll(List.of("-sS", "-sV", "--top-ports", "1000", "--max-rate", "100",
                "--max-retries", "2")));
        assertTrue(process.commands.get(1).contains("--version-light"), "UDP keeps its light version scan");
    }

    private ProcessNmapRunner runner(Recorder process) {
        return new ProcessNmapRunner(
                process, new NmapXmlMerger(), "nmap", 30, 20, outputDir.toString());
    }

    private long outputFileCount() {
        try (Stream<Path> files = Files.list(outputDir)) {
            return files.count();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static final class Recorder implements ProcessRunner {

        private final List<List<String>> commands = new ArrayList<>();
        private final List<Duration> timeouts = new ArrayList<>();
        private final String tcpXml;
        private final String udpXml;
        private final ProcessResult tcpForced;
        private final ProcessResult udpForced;

        private Recorder(String tcpXml, String udpXml,
                         ProcessResult tcpForced, ProcessResult udpForced) {
            this.tcpXml = tcpXml;
            this.udpXml = udpXml;
            this.tcpForced = tcpForced;
            this.udpForced = udpForced;
        }

        static Recorder success() {
            return new Recorder(TCP_XML, UDP_XML, null, null);
        }

        static Recorder tcpFailure() {
            return new Recorder(TCP_XML, UDP_XML,
                    ProcessResult.failed(2, "tcp denied"), null);
        }

        static Recorder tcpTimeout() {
            return new Recorder(TCP_XML, UDP_XML,
                    ProcessResult.timedOut("tcp timeout"), null);
        }

        static Recorder udpFailure() {
            return new Recorder(TCP_XML, UDP_XML,
                    null, ProcessResult.failed(3, "udp denied"));
        }

        static Recorder invalidXml() {
            return new Recorder("not xml", "not xml", null, null);
        }

        @Override
        public ProcessResult run(List<String> command, Duration timeout) {
            commands.add(List.copyOf(command));
            timeouts.add(timeout);

            boolean udp = command.contains("-sU");
            ProcessResult forced = udp ? udpForced : tcpForced;
            if (forced != null) {
                return forced;
            }

            Path output = outputPath(command);
            try {
                Files.writeString(output, udp ? udpXml : tcpXml, StandardCharsets.UTF_8);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            return ProcessResult.ok("ok");
        }

        private static Path outputPath(List<String> command) {
            int index = command.indexOf("-oX");
            if (index < 0 || index + 1 >= command.size()) {
                throw new IllegalStateException("missing -oX in command");
            }
            return Path.of(command.get(index + 1));
        }
    }

    private static final String TCP_XML = """
            <?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE nmaprun>
            <nmaprun scanner="nmap" args="nmap -sS" start="1700000000" version="7.98" xmloutputversion="1.05">
              <scaninfo type="syn" protocol="tcp" numservices="1000" services="1-1000"/>
              <host>
                <status state="up" reason="arp-response"/>
                <address addr="192.168.1.5" addrtype="ipv4"/>
                <ports>
                  <port protocol="tcp" portid="80"><state state="open" reason="syn-ack"/><service name="http" product="nginx" version="1.31.8"/><script id="http-title" output="Admin Login"/></port>
                </ports>
              </host>
              <runstats><finished time="1700000001" timestr="2023-11-14T22:13:21Z" elapsed="1" summary="tcp" exit="success"/><hosts up="1" down="0" total="1"/></runstats>
            </nmaprun>
            """;

    private static final String UDP_XML = """
            <?xml version="1.0" encoding="UTF-8"?>
            <!DOCTYPE nmaprun>
            <nmaprun scanner="nmap" args="nmap -sU" start="1700000010" version="7.98" xmloutputversion="1.05">
              <scaninfo type="udp" protocol="udp" numservices="5" services="53,123,161,1900,5353"/>
              <host>
                <status state="up" reason="arp-response"/>
                <address addr="192.168.1.5" addrtype="ipv4"/>
                <ports>
                  <port protocol="udp" portid="1900"><state state="open" reason="udp-response"/><service name="upnp" product="MiniUPnP" version="2.1"/></port>
                </ports>
              </host>
              <runstats><finished time="1700000011" timestr="2023-11-14T22:13:31Z" elapsed="1" summary="udp" exit="success"/><hosts up="1" down="0" total="1"/></runstats>
            </nmaprun>
            """;
}
