package ro.cyberquest.agent;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class AgentScanServiceTest {
    @TempDir Path directory;
    private static final URI BACKEND = URI.create("http://127.0.0.1:8080");
    private static final AgentNetwork.Info NETWORK =
            new AgentNetwork.Info("wlp2s0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", "RSH-devspark");
    private static final String XML =
            "<nmaprun><host><address addr=\"192.168.1.10\" addrtype=\"ipv4\"/></host>"
            + "<host><address addr=\"192.168.1.42\" addrtype=\"ipv4\"/></host></nmaprun>";

    private record Harness(AgentScanService service, List<List<String>> commands,
                           AtomicReference<Map<String, String>> hints) { }

    private Harness harness(boolean uploadFails, int exitCode, String diagnostics) {
        List<List<String>> commands = Collections.synchronizedList(new ArrayList<>());
        AtomicReference<Map<String, String>> hints = new AtomicReference<>(Map.of());
        ProcessRunner nmapRunner = (command, timeout) -> {
            if (command.contains("--version")) return new ProcessRunner.Result(0, false, "Nmap version 7.94\n");
            commands.add(List.copyOf(command));
            Path xml = Path.of(command.get(command.indexOf("-oX") + 1));
            Files.writeString(xml, XML);
            return new ProcessRunner.Result(exitCode, false, diagnostics);
        };
        ProcessRunner resolver = (command, timeout) -> {
            String joined = String.join(" ", command);
            if (joined.equals("hostname")) return new ProcessRunner.Result(0, false, "agent-host\n");
            if (joined.startsWith("getent hosts 192.168.1.10")) {
                return new ProcessRunner.Result(0, false, "192.168.1.10 printer.lan\n");
            }
            return new ProcessRunner.Result(2, false, "");
        };
        NmapService nmap = new NmapService(nmapRunner, "nmap", 5, 5, 5);
        AgentUploader uploader = (backend, credential, tcp, udp, hostnames) -> {
            hints.set(Map.copyOf(hostnames));
            if (uploadFails) throw new IllegalStateException("upload failed");
            return 99L;
        };
        AgentScanService service = new AgentScanService(nmap, uploader, new AgentHostnames(resolver),
                "devspark", List.of(), directory);
        return new Harness(service, commands, hints);
    }

    private AgentScanService.Outcome run(Harness h, String target, boolean confirm) {
        return h.service().run(new AgentScanService.Job("req-1", target, confirm), NETWORK, BACKEND, "credential");
    }

    @Test void authorizedScanRunsBothProfilesUploadsAndKeepsOnlyLocalHints() {
        Harness h = harness(false, 0, "ok");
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

        assertEquals("printer.lan", h.hints().get().get("192.168.1.10"));
        assertEquals("agent-host", h.hints().get().get("192.168.1.42"));
        assertEquals(2, h.hints().get().size());
    }

    @Test void publicTargetIsRejectedBeforeNmap() {
        Harness h = harness(false, 0, "ok");
        var result = run(h, "8.8.8.8", true);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("PUBLIC_IP"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void outOfScopePrivateTargetIsRejected() {
        Harness h = harness(false, 0, "ok");
        var result = run(h, "10.0.0.0/24", true);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("OUT_OF_SCOPE"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void missingConfirmationIsRejected() {
        Harness h = harness(false, 0, "ok");
        var result = run(h, "192.168.1.0/24", false);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("CONFIRM_REQUIRED"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void wrongHotspotIsRejected() {
        Harness h = harness(false, 0, "ok");
        var guest = new AgentNetwork.Info("wlp2s0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", "Venue-WiFi");
        var result = h.service().run(new AgentScanService.Job("req-1", "192.168.1.0/24", true),
                guest, BACKEND, "credential");
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("NOT_TEAM_HOTSPOT"));
        assertTrue(h.commands().isEmpty());
    }

    @Test void emptyTargetUsesTheDetectedSubnet() {
        Harness h = harness(false, 0, "ok");
        var result = run(h, null, true);
        assertEquals("DONE", result.status());
        assertEquals("192.168.1.0/24", h.commands().get(0).get(h.commands().get(0).size() - 1));
    }

    @Test void uploadFailureIsReported() {
        Harness h = harness(true, 0, "ok");
        var result = run(h, "192.168.1.0/24", true);
        assertEquals("FAILED", result.status());
        assertTrue(result.error().contains("upload failed"));
    }

    @Test void rawDiagnosticsAreNeverForwarded() {
        Harness h = harness(false, 1, "secret-host.lan 192.168.1.10");
        var result = run(h, "192.168.1.0/24", true);
        assertEquals("FAILED", result.status());
        assertFalse(result.error().contains("secret-host"));
        assertFalse(result.error().contains("192.168.1.10"));
        assertTrue(result.error().contains("exit 1"));
    }
}
