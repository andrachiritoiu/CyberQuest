package ro.cyberquest.app.live;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapScanResult;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** C8: scanarea live asincrona, cu FakeNmapRunner (fara nmap real) si reteaua mock 192.168.1.0/24 / RSH-devspark. */
@SpringBootTest
@AutoConfigureMockMvc
class LiveScanApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    FakeNmapRunner nmap;

    @Autowired
    LiveScanService live;

    @Autowired
    ScanRepository scans;

    @Autowired
    ObjectMapper mapper;

    @BeforeEach
    void clean() throws Exception {
        nmap.reset();
        waitIdle();
        scans.deleteAll();
    }

    @AfterEach
    void idle() throws Exception {
        nmap.reset();
        waitIdle();
    }

    private void waitIdle() throws InterruptedException {
        for (int i = 0; i < 200 && live.running() != null; i++) {
            Thread.sleep(25);
        }
    }

    private ResultActions start(String body) throws Exception {
        return mvc.perform(post("/api/scans/live").header("X-CyberQuest-Confirm", "1")
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private long startOk() throws Exception {
        String body = start("{\"target\":\"192.168.1.0/24\",\"confirm\":true}")
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status").value("running"))
                .andExpect(jsonPath("$.target").value("192.168.1.0/24"))
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body).get("scan_id").asLong();
    }

    /** Ca UI-ul: polling pe GET /api/scans/{id} pana cand status != running. */
    private JsonNode poll(long id) throws Exception {
        for (int i = 0; i < 200; i++) {
            JsonNode scan = mapper.readTree(mvc.perform(get("/api/scans/" + id)).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
            if (!"running".equals(scan.get("status").asText())) {
                return scan;
            }
            Thread.sleep(25);
        }
        throw new AssertionError("Scanarea " + id + " nu s-a terminat");
    }

    @Test
    void liveScanCompletesWithFindingsAndTrace() throws Exception {
        long id = startOk();
        JsonNode scan = poll(id);
        assertEquals("done", scan.get("status").asText());
        assertEquals("live", scan.get("source").asText());
        assertEquals(60, scan.get("network_score").asInt());
        assertEquals("TELNET_OPEN", scan.get("first_fix_code").asText());
        assertTrue(scan.get("findings").get(1).get("evidence_line").isInt());

        mvc.perform(get("/api/scans/" + id + "/trace"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.steps.length()").value(6))
                .andExpect(jsonPath("$.steps[0].step").value("start"))
                .andExpect(jsonPath("$.steps[0].detail.source").value("live"))
                .andExpect(jsonPath("$.steps[0].detail.target").value("192.168.1.0/24"));
    }

    @Test
    void discoveryWarningReachesTheTraceApiWithoutFailingTheScan() throws Exception {
        nmap.willReportDiscovery(new NmapScanResult.Discovery("failed", 0, 0,
                java.util.List.of("Host discovery did not complete (timed out after 60 s); the scan continued without it.")));
        long id = startOk();
        JsonNode scan = poll(id);
        assertEquals("done", scan.get("status").asText());

        mvc.perform(get("/api/scans/" + id + "/trace"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.steps[0].detail.discovery.status").value("failed"))
                .andExpect(jsonPath("$.steps[0].detail.discovery.hosts_found").value(0))
                .andExpect(jsonPath("$.steps[0].detail.discovery.warnings[0]")
                        .value(org.hamcrest.Matchers.startsWith("Host discovery did not complete")));
    }

    @Test
    void guardRefusalsAreImmediate() throws Exception {
        start("{\"target\":\"8.8.8.8\",\"confirm\":true}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error_code").value("PUBLIC_IP"));
        start("{\"target\":\"192.168.50.0/24\",\"confirm\":true}")
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error_code").value("OUT_OF_SCOPE"));
        start("{\"target\":\"192.168.1.0/24\"}")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.error_code").value("CONFIRM_REQUIRED"));
        assertEquals(0, scans.list().size(), "un refuz nu creeaza nicio scanare");
    }

    @Test
    void onlyOneScanAtATime() throws Exception {
        CountDownLatch gate = new CountDownLatch(1);
        nmap.blockUntil(gate);
        long first = startOk();
        start("{\"target\":\"192.168.1.5\",\"confirm\":true}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error_code").value("SCAN_IN_PROGRESS"));
        gate.countDown();
        assertEquals("done", poll(first).get("status").asText());
        assertEquals(1, scans.list().size());
    }

    @Test
    void nmapFailureMarksScanFailed() throws Exception {
        nmap.willFail(() -> NmapScanException.failed("nmap timed out", null));
        JsonNode scan = poll(startOk());
        assertEquals("failed", scan.get("status").asText());
        assertEquals("NMAP_FAILED", scan.get("error").asText());
    }

    @Test
    void nmapNotFoundAndPermissionCodesReachTheScan() throws Exception {
        for (String code : new String[]{NmapScanException.NMAP_NOT_FOUND, NmapScanException.NMAP_PERMISSION}) {
            nmap.willFail(() -> NmapScanException.failed(code, "simulated", null));
            JsonNode scan = poll(startOk());
            assertEquals("failed", scan.get("status").asText());
            assertEquals(code, scan.get("error").asText());
        }
    }

    @Test
    void brokenNmapOutputMarksScanFailed() throws Exception {
        nmap.willReturn("xml/broken.xml");
        JsonNode scan = poll(startOk());
        assertEquals("failed", scan.get("status").asText());
        assertEquals("PARSE_ERROR", scan.get("error").asText());
    }
}
