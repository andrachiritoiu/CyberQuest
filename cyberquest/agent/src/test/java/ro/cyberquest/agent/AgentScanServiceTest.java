package ro.cyberquest.agent;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class AgentScanServiceTest {
    @TempDir Path directory;
    private static final URI BACKEND = URI.create("http://127.0.0.1:8080");
    private static final AgentNetwork.Info NETWORK =
            new AgentNetwork.Info("wlp2s0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", "RSH-devspark");

    private record Harness(AgentScanService service, List<List<String>> commands) { }

    private Harness harness(boolean uploadFails) {
        List<List<String>> commands = Collections.synchronizedList(new ArrayList<>());
        ProcessRunner runner = (command, timeout) -> {
            if (command.contains("--version")) {
                return new ProcessRunner.Result(0, false, "Nmap version 7.94\n");
            }
            commands.add(List.copyOf(command));
            Path xml = Path.of(command.get(command.indexOf("-oX") + 1));
            Files.writeString(xml, "<nmaprun></nmaprun>");
            return new ProcessRunner.Result(0, false, "ok");
        };
        NmapService nmap = new NmapService(runner, "nmap", 5, 5, 5);
        AgentUploader uploader = (backend, credential, tcp, udp) -> {
            if (uploadFails) throw new IllegalStateException("upload failed");
            return 99L;
        };
        return new Harness(new AgentScanService(nmap, uploader, "devspark", List.of(), directory), commands);
    }

    private AgentScanService.Outcome run(Harness h, String target, boolean confirm) {
        return h.service().run(new AgentScanService.Job("req-1", target, confirm), NETWORK, BACKEND, "credential");
    }

    @Test void authorizedScanRunsBothProfilesAndUploads() {
        Harness h = harness(false);
        var result = run(h, "192.168.1.0/24", true);
        assertEquals("DONE", result.status());
        assertEquals(Long.valueOf(99), result.scanId());
        assertNull(result.error());
        assertEquals(2, h.commands().size());

        List<String> tcp = h.commands().get(0);
        List<String> udp = h.commands().get(1);
        assertTrue(tcp.contains("-sS"));
        assertTrue(tcp.contains("--top-ports"));
        assertTrue(tcp.contains("1000"));
        assertEquals("192.168.1.0/24", tcp.get(tcp.size() - 1));
        assertTrue(udp.contains("-sU"));
        assertTrue(udp.contains("U:53,123,161,1900,5353"));
        assertEquals("192.168.1.0/24", udp.get(udp.size() - 1));
    }

    @Test void publicTargetIsRejectedBeforeNmap() {
        Harness h = harness(false);
        var result = run(h, "8.8.8.8", true);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("PUBLIC_IP"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void outOfScopePrivateTargetIsRejected() {
        Harness h = harness(false);
        var result = run(h, "10.0.0.0/24", true);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("OUT_OF_SCOPE"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void missingConfirmationIsRejected() {
        Harness h = harness(false);
        var result = run(h, "192.168.1.0/24", false);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("CONFIRM_REQUIRED"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void wrongHotspotIsRejected() {
        Harness h = harness(false);
        var guest = new AgentNetwork.Info("wlp2s0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", "Venue-WiFi");
        var result = h.service().run(new AgentScanService.Job("req-1", "192.168.1.0/24", true),
                guest, BACKEND, "credential");
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("NOT_TEAM_HOTSPOT"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void emptyTargetUsesTheDetectedSubnet() {
        Harness h = harness(false);
        var result = run(h, null, true);
        assertEquals("DONE", result.status());
        assertEquals("192.168.1.0/24", h.commands().get(0).get(h.commands().get(0).size() - 1));
    }

    @Test void uploadFailureIsReported() {
        Harness h = harness(true);
        var result = run(h, "192.168.1.0/24", true);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("upload failed"));
    }
}
