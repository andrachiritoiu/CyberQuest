package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.live.FakeNmapRunner;
import ro.cyberquest.app.live.LiveScanService;
import ro.cyberquest.app.net.NetworkAdapter;
import ro.cyberquest.app.net.NetworkInfo;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapXmlMerger;
import ro.cyberquest.app.scan.ProcessNmapRunner;
import ro.cyberquest.app.scan.ProcessResult;
import ro.cyberquest.engine.guard.NetworkContext;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static ro.cyberquest.app.security.SecurityTestSupport.assertCleanError;
import static ro.cyberquest.app.security.SecurityTestSupport.body;

/**
 * A8 – Grupa 3: guardrail-ul prin POST /api/scans/live, cu o retea falsa controlabila si runner-ul nmap fals.
 * Niciun test nu porneste nmap real.
 */
@SpringBootTest
@AutoConfigureMockMvc
class LiveGuardApiTest {

    /** Reteaua "detectata", schimbata de fiecare test. Implicit: hotspot-ul echipei, 192.168.1.0/24. */
    static final class ControllableNetwork implements NetworkAdapter {
        volatile NetworkInfo info = hotspot();

        static NetworkInfo hotspot() {
            return NetworkInfo.of("wlan0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", "RSH-devspark");
        }

        @Override
        public NetworkInfo detect() {
            return info;
        }
    }

    @TestConfiguration
    static class Config {
        @Bean
        @Primary
        ControllableNetwork controllableNetwork() {
            return new ControllableNetwork();
        }
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    ControllableNetwork network;

    @Autowired
    FakeNmapRunner nmap;

    @Autowired
    LiveScanService live;

    @Autowired
    ScanRepository scans;

    @TempDir
    Path tmp;

    @BeforeEach
    void setUp() throws Exception {
        network.info = ControllableNetwork.hotspot();
        waitIdle();
        nmap.reset();
        scans.deleteAll();
    }

    @AfterEach
    void tearDown() throws Exception {
        nmap.reset();
        waitIdle();
    }

    private void waitIdle() throws InterruptedException {
        for (int i = 0; i < 400 && live.running() != null; i++) {
            Thread.sleep(25);
        }
    }

    private MvcResult start(String json) throws Exception {
        return mvc.perform(post("/api/scans/live").header("X-CyberQuest-Confirm", "1")
                .contentType(MediaType.APPLICATION_JSON).content(json)).andReturn();
    }

    private void assertRefused(String target, int status, String code) throws Exception {
        String json = mapper.writeValueAsString(java.util.Map.of("target", target, "confirm", true));
        assertCleanError(mapper, start(json), status, code);
        assertEquals(0, nmap.calls(), "runner-ul nmap nu are voie sa fie apelat pentru: " + target);
        assertEquals(0, scans.list().size(), "un refuz nu creeaza nicio scanare: " + target);
    }

    // 1, 2, 3, 6, 7
    @ParameterizedTest(name = "[{index}] {0} -> {2}")
    @CsvSource(delimiter = '|', textBlock = """
            8.8.8.8          | 403 | PUBLIC_IP
            10.0.0.0/8       | 400 | TOO_LARGE
            172.16.0.0/12    | 400 | TOO_LARGE
            192.168.0.0/16   | 400 | TOO_LARGE
            192.168.50.0/24  | 403 | OUT_OF_SCOPE
            10.1.2.3         | 403 | OUT_OF_SCOPE
            localhost        | 400 | INVALID_TARGET
            127.0.0.1        | 403 | RESERVED_IP
            169.254.1.1      | 403 | RESERVED_IP
            224.0.0.1        | 403 | RESERVED_IP
            ::1              | 400 | IPV6_NOT_SUPPORTED
            scanme.nmap.org  | 400 | INVALID_TARGET
            """)
    void refusedTargets(String target, int status, String code) throws Exception {
        assertRefused(target, status, code);
    }

    // 4
    @Test
    void wrongHotspotIsRefused() throws Exception {
        for (String ssid : new String[]{"RSH-12", "RSH-devspark2", "rsh-devspark", "RSH-", "", null, "SmartHack-Guest"}) {
            network.info = NetworkInfo.of("wlan0", "192.168.1.42", "192.168.1.0/24", "192.168.1.1", ssid);
            assertRefused("192.168.1.0/24", 403, "NOT_TEAM_HOTSPOT");
        }
    }

    // 5
    @Test
    void missingOrFalseConfirmIsRefused() throws Exception {
        for (String json : new String[]{"{\"target\":\"192.168.1.0/24\"}",
                "{\"target\":\"192.168.1.0/24\",\"confirm\":false}",
                "{\"target\":\"192.168.1.0/24\",\"confirm\":null}"}) {
            assertCleanError(mapper, start(json), 400, "CONFIRM_REQUIRED");
        }
        assertEquals(0, nmap.calls());
        assertEquals(0, scans.list().size());
    }

    // 8
    @Test
    void injectedNmapOptionsNeverReachTheRunner() throws Exception {
        for (String target : new String[]{"192.168.1.5 -oN /tmp/x", "192.168.1.5 --script vuln", "192.168.1.5;calc",
                "192.168.1.5\n--script x", "-iL /etc/passwd", "192.168.1.5 && dir", "192.168.1.5|whoami",
                "$(reboot)", "192.168.1.5`id`", "--top-ports=65535"}) {
            assertRefused(target, 400, "INVALID_TARGET");
        }
    }

    // 9
    @Test
    void validTargetReachesTheRunnerNormalized() throws Exception {
        MvcResult r = start("{\"target\":\"192.168.1.20/28\",\"confirm\":true}");
        assertEquals(202, r.getResponse().getStatus(), body(r));
        assertEquals("192.168.1.16/28", mapper.readTree(body(r)).get("target").asText());
        waitIdle();
        assertEquals(1, nmap.calls());
        assertEquals("192.168.1.16/28", nmap.lastTarget(), "tinta normalizata, nu textul primit");
    }

    // 9 (lista de argumente pentru procesul nmap)
    @Test
    void nmapProcessGetsTheTargetAsOneSeparateArgument() {
        List<List<String>> commands = new ArrayList<>();
        ProcessNmapRunner runner = new ProcessNmapRunner((command, timeout) -> {
            commands.add(List.copyOf(command));
            return ProcessResult.failed(1, "stop dupa ce am inregistrat comanda");
        }, new NmapXmlMerger(), "nmap", 360, 180, tmp.toString());

        NetworkContext hotspot = new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), "devspark");
        assertThrows(NmapScanException.class, () -> runner.scan("192.168.1.20/28", hotspot, true));

        assertEquals(1, commands.size());
        List<String> cmd = commands.get(0);
        assertEquals("nmap", cmd.get(0));
        assertEquals(1, cmd.stream().filter("192.168.1.16/28"::equals).count(), "tinta apare o singura data: " + cmd);
        assertEquals("192.168.1.16/28", cmd.get(cmd.size() - 1));
        for (String arg : cmd) {
            assertFalse(arg.contains("192.168.1.16/28") && !arg.equals("192.168.1.16/28"),
                    "tinta concatenata in alt argument: " + arg);
        }
        assertFalse(String.join(" ", cmd).contains(";"));

        commands.clear();
        assertThrows(NmapScanException.class, () -> runner.scan("192.168.1.5 -oN /tmp/x", hotspot, true));
        assertTrue(commands.isEmpty(), "o tinta invalida nu porneste niciun proces");
    }

    // 10
    @Test
    void secondScanWhileOneIsRunningIsRefused() throws Exception {
        CountDownLatch gate = new CountDownLatch(1);
        nmap.blockUntil(gate);
        MvcResult first = start("{\"target\":\"192.168.1.0/24\",\"confirm\":true}");
        assertEquals(202, first.getResponse().getStatus());
        for (int i = 0; i < 200 && nmap.calls() == 0; i++) {
            Thread.sleep(10);
        }
        MvcResult second = start("{\"target\":\"192.168.1.5\",\"confirm\":true}");
        assertCleanError(mapper, second, 409, "SCAN_IN_PROGRESS");
        gate.countDown();
        waitIdle();
        assertEquals(1, nmap.calls(), "nu doua scanari paralele");
        assertEquals(1, scans.list().size());
    }
}
