package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.live.LiveScanService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static ro.cyberquest.app.security.SecurityTestSupport.assertCleanError;
import static ro.cyberquest.app.security.SecurityTestSupport.body;
import static ro.cyberquest.app.security.SecurityTestSupport.realNmapXml;

/** A8 – Grupa 4: doar localhost (Host), aceeasi origine (Origin), antetul de confirmare si stergerea istoricului. */
@SpringBootTest
@AutoConfigureMockMvc
class LocalhostSecurityTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    ScanRepository scans;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    LiveScanService live;

    @Value("${server.address}")
    String serverAddress;

    /** Ca serverul real: portul local 8080 (MockMvc foloseste implicit 80). */
    private static final RequestPostProcessor PORT_8080 = r -> {
        r.setLocalPort(8080);
        r.setServerPort(8080);
        return r;
    };

    @BeforeEach
    void clean() throws Exception {
        waitIdle();
        scans.deleteAll();
    }

    @AfterEach
    void idle() throws Exception {
        waitIdle();
    }

    private void waitIdle() throws InterruptedException {
        for (int i = 0; i < 400 && live.running() != null; i++) {
            Thread.sleep(25);
        }
    }

    private MockHttpServletRequestBuilder importReq() throws Exception {
        return multipart("/api/scans/import").file(new MockMultipartFile("file", "v.xml", "text/xml", realNmapXml()));
    }

    private long importValid() throws Exception {
        MvcResult r = mvc.perform(importReq().header("X-CyberQuest-Confirm", "1")).andReturn();
        assertEquals(201, r.getResponse().getStatus(), body(r));
        return mapper.readTree(body(r)).get("scan_id").asLong();
    }

    // --- 1, 2: Host -------------------------------------------------------------------------------

    @Test
    void foreignHostIsRefusedOnGetAndPost() throws Exception {
        assertCleanError(mapper, mvc.perform(get("/api/scans").header("Host", "evil.com")).andReturn(),
                403, "FORBIDDEN_HOST");
        assertCleanError(mapper, mvc.perform(importReq().header("Host", "evil.com:8080")
                .header("X-CyberQuest-Confirm", "1")).andReturn(), 403, "FORBIDDEN_HOST");
        assertEquals(0, scans.list().size());
    }

    @Test
    void hostWithLocalPrefixIsRefused() throws Exception {
        java.util.List<String> accepted = new java.util.ArrayList<>();
        for (String host : new String[]{"127.0.0.1.evil.com", "localhost.evil.com", "localhost:8080.evil.com",
                "127.0.0.1:8080@evil.com", "localhost:evil"}) {
            MvcResult r = mvc.perform(get("/api/scans").header("Host", host)).andReturn();
            if (r.getResponse().getStatus() != 403) {
                accepted.add(host);
            } else {
                assertCleanError(mapper, r, 403, "FORBIDDEN_HOST");
            }
        }
        assertEquals(java.util.List.of(), accepted, "Host-uri false acceptate");
    }

    @Test
    void localHostsAreAccepted() throws Exception {
        for (String host : new String[]{"127.0.0.1:8080", "localhost:8080", "127.0.0.1", "LOCALHOST:8080"}) {
            assertEquals(200, mvc.perform(get("/api/scans").header("Host", host)).andReturn().getResponse().getStatus(), host);
        }
    }

    // --- 3: Origin --------------------------------------------------------------------------------

    @Test
    void foreignOriginIsRefusedOnPostAndDelete() throws Exception {
        long id = importValid();
        assertCleanError(mapper, mvc.perform(importReq().with(PORT_8080).header("Origin", "http://evil.com")
                .header("X-CyberQuest-Confirm", "1")).andReturn(), 403, "FORBIDDEN_ORIGIN");
        assertCleanError(mapper, mvc.perform(delete("/api/history").with(PORT_8080).param("confirm", "true")
                .header("Origin", "http://evil.com").header("X-CyberQuest-Confirm", "1")).andReturn(),
                403, "FORBIDDEN_ORIGIN");
        assertCleanError(mapper, mvc.perform(delete("/api/history").with(PORT_8080).param("confirm", "true")
                .header("Origin", "http://localhost:8080.evil.com").header("X-CyberQuest-Confirm", "1")).andReturn(),
                403, "FORBIDDEN_ORIGIN");
        assertEquals(1, scans.list().size(), "istoricul nu are voie sa fie sters de alt site");
        assertTrue(scans.findById(id).isPresent());
    }

    @Test
    void sameOriginIsAccepted() throws Exception {
        MvcResult r = mvc.perform(importReq().with(PORT_8080).header("Origin", "http://localhost:8080")
                .header("X-CyberQuest-Confirm", "1")).andReturn();
        assertEquals(201, r.getResponse().getStatus(), body(r));
        MvcResult d = mvc.perform(delete("/api/history").with(PORT_8080).param("confirm", "true")
                .header("Origin", "http://127.0.0.1:8080").header("X-CyberQuest-Confirm", "1")).andReturn();
        assertEquals(204, d.getResponse().getStatus(), body(d));
    }

    // --- 4: antetul X-CyberQuest-Confirm ----------------------------------------------------------

    @Test
    void mutatingRequestsNeedTheConfirmHeader() throws Exception {
        long id = importValid();
        long notificationId = jdbc.queryForObject("SELECT MIN(id) FROM notifications", Long.class);

        MockHttpServletRequestBuilder[] withoutHeader = {
                importReq(),
                post("/api/scans/live").contentType(MediaType.APPLICATION_JSON).content("{\"target\":\"192.168.1.0/24\",\"confirm\":true}"),
                delete("/api/history").param("confirm", "true"),
                put("/api/preferences").contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"en\"}"),
                post("/api/notifications/" + notificationId + "/read"),
        };
        for (MockHttpServletRequestBuilder b : withoutHeader) {
            assertCleanError(mapper, mvc.perform(b).andReturn(), 403, "CONFIRM_HEADER_REQUIRED");
        }
        assertEquals(1, scans.list().size(), "nimic nu s-a schimbat fara antet");
        assertEquals(0, jdbc.queryForObject("SELECT read FROM notifications WHERE id = ?", Integer.class, notificationId));

        // Cu antet: fiecare cerere trece de filtru.
        assertEquals(201, mvc.perform(importReq().header("X-CyberQuest-Confirm", "1")).andReturn().getResponse().getStatus());
        assertEquals(200, mvc.perform(put("/api/preferences").header("X-CyberQuest-Confirm", "1")
                .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"ro\"}")).andReturn().getResponse().getStatus());
        assertEquals(204, mvc.perform(post("/api/notifications/" + notificationId + "/read")
                .header("X-CyberQuest-Confirm", "1")).andReturn().getResponse().getStatus());
        assertEquals(202, mvc.perform(post("/api/scans/live").header("X-CyberQuest-Confirm", "1")
                .contentType(MediaType.APPLICATION_JSON).content("{\"target\":\"192.168.1.0/24\",\"confirm\":true}"))
                .andReturn().getResponse().getStatus());
        waitIdle();
        assertEquals(204, mvc.perform(delete("/api/history").param("confirm", "true").header("X-CyberQuest-Confirm", "1"))
                .andReturn().getResponse().getStatus());
        assertTrue(scans.findById(id).isEmpty());
    }

    // --- 5: DELETE /api/history -------------------------------------------------------------------

    @Test
    void historyDeleteWithoutConfirmationDeletesNothing() throws Exception {
        importValid();
        importValid();
        int[] before = counts();
        assertTrue(before[0] == 2 && before[1] > 0 && before[2] > 0, java.util.Arrays.toString(before));

        assertCleanError(mapper, mvc.perform(delete("/api/history").header("X-CyberQuest-Confirm", "1")).andReturn(),
                400, "CONFIRM_REQUIRED");
        assertCleanError(mapper, mvc.perform(delete("/api/history").param("confirm", "false")
                .header("X-CyberQuest-Confirm", "1")).andReturn(), 400, "CONFIRM_REQUIRED");
        assertEquals(java.util.Arrays.toString(before), java.util.Arrays.toString(counts()));

        assertEquals(204, mvc.perform(delete("/api/history").param("confirm", "true").header("X-CyberQuest-Confirm", "1"))
                .andReturn().getResponse().getStatus());
        assertEquals("[0, 0, 0, 0, 0, 0]", java.util.Arrays.toString(counts()));
    }

    /** scans, audit_events, notifications, devices, ports, findings */
    private int[] counts() {
        String[] tables = {"scans", "audit_events", "notifications", "devices", "ports", "findings"};
        int[] out = new int[tables.length];
        for (int i = 0; i < tables.length; i++) {
            out[i] = jdbc.queryForObject("SELECT COUNT(*) FROM " + tables[i], Integer.class);
        }
        return out;
    }

    // --- 6: server.address --------------------------------------------------------------------------

    @Test
    void serverListensOnlyOnLoopback() {
        assertEquals("127.0.0.1", serverAddress);
        assertNotEquals("0.0.0.0", serverAddress);
    }
}
