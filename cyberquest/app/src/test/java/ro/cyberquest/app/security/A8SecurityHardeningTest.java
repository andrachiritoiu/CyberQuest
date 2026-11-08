package ro.cyberquest.app.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.engine.guard.GuardCode;
import ro.cyberquest.engine.guard.NetworkContext;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * A8 hardening gaps not covered by A8SecurityBatteryTest,
 * LocalhostGuardFilterTest, LiveScanApiTest, ProcessNmapRunnerTest,
 * ScopeGuardTest, NmapXmlParserTest, or ImportApiTest.
 */
@SpringBootTest
@AutoConfigureMockMvc
class A8SecurityHardeningTest {

    private static final String LOCAL_HOST = "127.0.0.1:8080";

    @Autowired
    MockMvc mvc;

    @Autowired
    ScanRepository scans;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    @Test
    void liveScanWithWrongConfirmHeaderValueIsForbiddenAndCreatesNoScan() throws Exception {
        mvc.perform(post("/api/scans/live")
                        .header("Host", LOCAL_HOST)
                        .header("X-CyberQuest-Confirm", "0")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.1.5\",\"confirm\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("CONFIRM_HEADER_REQUIRED"));

        assertEquals(0, scans.list().size());
    }

    @Test
    void historyDeleteWithWrongConfirmHeaderValueDoesNotDeleteHistory() throws Exception {
        importLab();
        assertEquals(1, scans.list().size());

        mvc.perform(delete("/api/history")
                        .param("confirm", "true")
                        .header("Host", LOCAL_HOST)
                        .header("X-CyberQuest-Confirm", "0"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("CONFIRM_HEADER_REQUIRED"));

        assertEquals(1, scans.list().size(), "History must survive a rejected anti-CSRF request");
    }

    /**
     * Regula hotspot-ului: SSID exact "RSH-" + cyberquest.team-name (implicit devspark), nu mai ^RSH-\d+$.
     * Hotspot-ul corect tot trebuie sa respecte toate celelalte conditii ale guardrail-ului.
     */
    @Test
    void hotspotSsidMatchesConfiguredTeamAndStillRequiresAllOtherGuardConditions() {
        assertFalse(ScopeGuard.isTeamHotspot("RSH-devspark", "2026"));
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT, ScopeGuard.check(
                "192.168.1.5",
                new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), "2026"),
                true).code());

        assertTrue(ScopeGuard.isTeamHotspot("RSH-2026", "2026"));
        NetworkContext numericHotspot =
                new NetworkContext("192.168.1.0/24", "RSH-2026", List.of(), "2026");
        String team = "devspark";
        NetworkContext hotspot =
                new NetworkContext("192.168.1.0/24", "RSH-devspark", List.of(), team);

        assertTrue(ScopeGuard.check("192.168.1.5", numericHotspot, true).allowed());
        assertEquals(GuardCode.CONFIRM_REQUIRED,
                ScopeGuard.check("192.168.1.5", hotspot, false).code());
        assertEquals(GuardCode.OUT_OF_SCOPE,
                ScopeGuard.check("192.168.50.5", hotspot, true).code());
        assertEquals(GuardCode.TOO_LARGE,
                ScopeGuard.check("192.168.0.0/16", hotspot, true).code());

        NetworkContext trailingSpace =
                new NetworkContext("192.168.1.0/24", "RSH-devspark ", List.of(), team);
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT,
                ScopeGuard.check("192.168.1.5", trailingSpace, true).code());

        NetworkContext numericSsid =
                new NetworkContext("192.168.1.0/24", "RSH-2026", List.of(), team);
        assertEquals(GuardCode.NOT_TEAM_HOTSPOT,
                ScopeGuard.check("192.168.1.5", numericSsid, true).code());
    }

    private void importLab() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "lab-small.xml", "text/xml",
                new ClassPathResource("xml/lab-small.xml").getContentAsByteArray());
        mvc.perform(multipart("/api/scans/import")
                        .file(file)
                        .header("Host", LOCAL_HOST)
                        .header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isCreated());
    }
}
