package ro.cyberquest.agent;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "agent.token=0123456789abcdef0123456789abcdef",
        "agent.pairing-heartbeat-enabled=false"
})
@AutoConfigureMockMvc
class AgentTest {
    @TempDir static Path scans;
    @DynamicPropertySource static void properties(DynamicPropertyRegistry p) {
        p.add("agent.scans-directory", () -> scans.toString());
    }
    static final String TOKEN = "0123456789abcdef0123456789abcdef";
    @Autowired MockMvc mvc;
    @Autowired ScanService service;
    @Autowired NmapService nmap;
    @MockBean ProcessRunner runner;

    @BeforeEach void available() throws Exception {
        when(runner.run(anyList(), any())).thenAnswer(invocation -> {
            List<String> command = invocation.getArgument(0);
            if (command.contains("--version")) {
                return new ProcessRunner.Result(0, false, "Nmap version 7.94 (mock test)\n");
            }
            Path file = Path.of(command.get(command.indexOf("-oX") + 1));
            try (var fixture = getClass().getResourceAsStream("/nmap-test.xml")) {
                Files.copy(fixture, file);
            }
            return new ProcessRunner.Result(0, false, "mock scan completed");
        });
    }

    @Test void health() throws Exception {
        mvc.perform(get("/api/local/health").header("Host", "127.0.0.1:8765"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.version").value("0.1.0"))
                .andExpect(jsonPath("$.agent").value("CyberQuest Local Agent"));
    }

    @Test void authenticationOriginAndHost() throws Exception {
        mvc.perform(post("/api/local/scan").header("Host", "127.0.0.1:8765")
                .contentType("application/json").content("{\"target\":\"127.0.0.1\",\"confirm\":true}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/local/nmap/status").header("Host", "127.0.0.1:8765")
                .header("X-Agent-Token", TOKEN).header("Origin", "https://example.org"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/local/health").header("Host", "attacker.example:8765"))
                .andExpect(status().isForbidden());
    }

    @Test void statusAndMissingNmap() throws Exception {
        assertTrue(nmap.status().installed());
        mvc.perform(get("/api/local/nmap/status").header("Host", "127.0.0.1:8765")
                .header("X-Agent-Token", TOKEN)).andExpect(status().isOk())
                .andExpect(jsonPath("$.installed").value(true));
        doThrow(new IOException("missing")).when(runner).run(anyList(), any());
        assertFalse(nmap.status().installed());
        assertTrue(nmap.status().message().contains("CYBERQUEST_NMAP_EXECUTABLE"));
        mvc.perform(post("/api/local/scan").header("Host", "127.0.0.1:8765")
                .header("X-Agent-Token", TOKEN).contentType("application/json")
                .content("{\"target\":\"127.0.0.1\",\"confirm\":true}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Install Nmap")));
    }

    @Test void rejectsTargetsAndRequiresConfirmation() throws Exception {
        for (String target : List.of("8.8.8.8", "localhost", "192.168.1.0/24", "127.0.0.1 --script all", "::1", "-oX")) {
            mvc.perform(post("/api/local/scan").header("Host", "127.0.0.1:8765")
                    .header("X-Agent-Token", TOKEN).contentType("application/json")
                    .content("{\"target\":\"" + target + "\",\"confirm\":true}"))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/local/scan").header("Host", "127.0.0.1:8765")
                .header("X-Agent-Token", TOKEN).contentType("application/json")
                .content("{\"target\":\"127.0.0.1\"}")).andExpect(status().isBadRequest());
        verifyNoInteractions(runner);
    }

    @Test void generatesDownloadsAndAnalyzesFixture() throws Exception {
        var result = service.scan(new ScanRequest("127.0.0.1", true));
        assertEquals("COMPLETED", result.status());
        assertTrue(Files.isRegularFile(scans.resolve(result.xmlFile())));
        var codes = result.devices().stream().flatMap(d -> d.findings().stream()).map(f -> f.code()).toList();
        assertTrue(codes.containsAll(List.of("HTTP_ADMIN_CLEARTEXT", "OUTDATED_SERVICE")));
        mvc.perform(get("/api/local/scans/" + result.scanId() + "/xml")
                .header("Host", "127.0.0.1:8765").header("X-Agent-Token", TOKEN))
                .andExpect(status().isOk()).andExpect(content().contentTypeCompatibleWith("application/xml"));
        mvc.perform(get("/api/local/scans/00000000-0000-0000-0000-000000000000/xml")
                .header("Host", "127.0.0.1:8765").header("X-Agent-Token", TOKEN))
                .andExpect(status().isNotFound());
        verify(runner, atLeastOnce()).run(argThat(c -> c.contains("-sT") && c.contains("-sV")
                && c.contains("http-title") && c.getLast().equals("127.0.0.1")), any());
    }

    @Test void executionFailureAndTimeout() throws Exception {
        doReturn(new ProcessRunner.Result(2, false, "test failure")).when(runner)
                .run(argThat(c -> c != null && c.contains("-oX")), any());
        var failed = service.scan(new ScanRequest("127.0.0.1", true));
        assertEquals("FAILED", failed.status());
        assertEquals(2, failed.exitCode());
        assertEquals("test failure", failed.diagnostics());
        assertNull(failed.xmlFile());
        doReturn(new ProcessRunner.Result(null, true, "partial output")).when(runner)
                .run(argThat(c -> c != null && c.contains("-oX")), any());
        var timeout = service.scan(new ScanRequest("127.0.0.1", true));
        assertEquals("TIMED_OUT", timeout.status());
        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> service.xml(timeout.scanId()));
        mvc.perform(post("/api/local/scan").header("Host", "127.0.0.1:8765")
                .header("X-Agent-Token", TOKEN).contentType("application/json")
                .content("{\"target\":\"127.0.0.1\",\"confirm\":true}"))
                .andExpect(status().isGatewayTimeout());
    }

    @Test void rejectsMalformedAndExternalEntityXml() throws Exception {
        for (String xml : List.of("<nmaprun>", "<wrong/>",
                "<!DOCTYPE nmaprun [<!ENTITY x SYSTEM 'file:///etc/passwd'>]><nmaprun>&x;</nmaprun>")) {
            doAnswer(invocation -> {
                List<String> command = invocation.getArgument(0);
                Files.writeString(Path.of(command.get(command.indexOf("-oX") + 1)), xml);
                return new ProcessRunner.Result(0, false, "");
            }).when(runner).run(argThat(c -> c != null && c.contains("-oX")), any());
            var result = service.scan(new ScanRequest("127.0.0.1", true));
            assertEquals("FAILED", result.status());
            assertFalse(Files.exists(scans.resolve("scan-" + result.scanId() + ".xml")));
        }
    }

    @Test void rejectsConcurrentScan() throws Exception {
        var entered = new java.util.concurrent.CountDownLatch(1);
        var release = new java.util.concurrent.CountDownLatch(1);
        doAnswer(invocation -> {
            entered.countDown();
            assertTrue(release.await(5, java.util.concurrent.TimeUnit.SECONDS));
            return new ProcessRunner.Result(1, false, "");
        }).when(runner).run(argThat(c -> c != null && c.contains("-oX")), any());
        try (var executor = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
            var first = executor.submit(() -> service.scan(new ScanRequest("127.0.0.1", true)));
            try {
                assertTrue(entered.await(5, java.util.concurrent.TimeUnit.SECONDS));
                var error = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                        () -> service.scan(new ScanRequest("127.0.0.1", true)));
                assertEquals(429, error.getStatusCode().value());
            } finally {
                release.countDown();
            }
            first.get(5, java.util.concurrent.TimeUnit.SECONDS);
        }
    }

    @Test void realProcessRunnerCapturesExitAndTimesOut() throws Exception {
        String java = Path.of(System.getProperty("java.home"), "bin",
                System.getProperty("os.name").startsWith("Windows") ? "java.exe" : "java").toString();
        var processRunner = new SystemProcessRunner();
        var version = processRunner.run(List.of(java, "-version"), Duration.ofSeconds(10));
        assertEquals(0, version.exitCode());
        assertFalse(version.timedOut());
        var timeout = processRunner.run(List.of(java, "-version"), Duration.ofNanos(1));
        assertTrue(timeout.timedOut());
    }
}
