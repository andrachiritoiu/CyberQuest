package ro.cyberquest.app.net;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import ro.cyberquest.app.history.ScanRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Numele echipei vine din configurare (cyberquest.team-name). Reteaua mock are SSID RSH-devspark,
 * deci cu echipa "altechipa" nu mai este hotspot-ul echipei si scanarea live este refuzata.
 */
@SpringBootTest(properties = "cyberquest.team-name=altechipa")
@AutoConfigureMockMvc
class TeamNameConfigTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TeamHotspot team;

    @Autowired
    ScanRepository scans;

    @Test
    void networkInfoUsesConfiguredTeam() throws Exception {
        assertEquals("altechipa", team.teamName());
        mvc.perform(get("/api/network/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ssid").value("RSH-devspark"))
                .andExpect(jsonPath("$.expected_ssid").value("RSH-altechipa"))
                .andExpect(jsonPath("$.is_team_hotspot").value(false));
    }

    @Test
    void liveScanIsRefusedOnAnotherTeamsHotspot() throws Exception {
        int before = scans.list().size();
        mvc.perform(post("/api/scans/live").header("X-CyberQuest-Confirm", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.1.0/24\",\"confirm\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("NOT_TEAM_HOTSPOT"))
                .andExpect(jsonPath("$.message_en").value(org.hamcrest.Matchers.containsString("RSH-altechipa")));
        assertEquals(before, scans.list().size(), "un refuz nu creeaza nicio scanare");
    }

    @Test
    void invalidTeamNamesStopStartup() {
        NetworkAdapter mock = new MockNetworkAdapter();
        for (String bad : new String[]{"", "   ", "dev spark", "RSH-devspark/../x", "ăîș", "a".repeat(29)}) {
            assertThrows(IllegalStateException.class, () -> new TeamHotspot(mock, bad), bad);
        }
        TeamHotspot ok = new TeamHotspot(mock, " devspark ");
        assertEquals("devspark", ok.teamName());
        assertEquals("RSH-devspark", ok.expectedSsid());
        assertTrue(ok.currentStatus().isTeamHotspot());
        assertFalse(new TeamHotspot(mock, "a".repeat(28)).currentStatus().isTeamHotspot());
    }
}
