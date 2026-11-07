package ro.cyberquest.app.notifications;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import ro.cyberquest.app.history.NotificationRepository;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** C5 (compare) si C6 (notificari) prin API, pe fisierele XML de test. */
@SpringBootTest
@AutoConfigureMockMvc
class CompareAndNotificationApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ScanRepository scans;

    @Autowired
    NotificationRepository notificationRepo;

    @Autowired
    NotificationService notificationService;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    ObjectMapper mapper;

    @BeforeEach
    void clean() {
        scans.deleteAll();
        jdbc.update("DELETE FROM preferences");
    }

    private long importXml(String name) throws Exception {
        byte[] xml = new ClassPathResource("xml/" + name).getContentAsByteArray();
        String body = mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", name, "text/xml", xml))
                        .header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body).get("scan_id").asLong();
    }

    private JsonNode notifications() throws Exception {
        return mapper.readTree(mvc.perform(get("/api/notifications"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private static List<String> events(JsonNode list) {
        List<String> out = new ArrayList<>();
        list.forEach(n -> out.add(n.get("event_type").asText() + " " + n.get("subject_key").asText()));
        return out;
    }

    @Test
    void compareBeforeAfter() throws Exception {
        long before = importXml("lab-small.xml");
        long after = importXml("lab-small-after.xml");

        mvc.perform(get("/api/scans/" + before + "/compare/" + after))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.before_scan_id").value(before))
                .andExpect(jsonPath("$.after_scan_id").value(after))
                .andExpect(jsonPath("$.score_before").value(60))
                .andExpect(jsonPath("$.score_after").value(65))
                .andExpect(jsonPath("$.score_delta").value(5))
                .andExpect(jsonPath("$.score_trend").value("up"))
                .andExpect(jsonPath("$.devices_new.length()").value(1))
                .andExpect(jsonPath("$.devices_new[0].ip").value("192.168.1.60"))
                .andExpect(jsonPath("$.devices_new[0].type").value("printer"))
                .andExpect(jsonPath("$.devices_gone.length()").value(0))
                .andExpect(jsonPath("$.devices_possible_change.length()").value(0))
                .andExpect(jsonPath("$.ports_opened.length()").value(1))
                .andExpect(jsonPath("$.ports_opened[0].port").value(3389))
                .andExpect(jsonPath("$.ports_closed.length()").value(2))
                .andExpect(jsonPath("$.ports_closed[0].port").value(23))
                .andExpect(jsonPath("$.ports_closed[1].port").value(80))
                .andExpect(jsonPath("$.findings_resolved.length()").value(2))
                .andExpect(jsonPath("$.findings_resolved[0].code").value("TELNET_OPEN"))
                .andExpect(jsonPath("$.findings_resolved[1].code").value("HTTP_ADMIN_CLEARTEXT"))
                .andExpect(jsonPath("$.findings_new.length()").value(2))
                .andExpect(jsonPath("$.findings_new[0].code").value("RDP_EXPOSED"))
                .andExpect(jsonPath("$.findings_new[1].code").value("PRINTER_RAW_EXPOSED"))
                .andExpect(jsonPath("$.findings_unverified.length()").value(0))
                .andExpect(jsonPath("$.mock").doesNotExist());
    }

    @Test
    void compareErrors() throws Exception {
        long done = importXml("lab-small.xml");
        long failed = scans.create(ScanRecord.SOURCE_LIVE, null, "192.168.1.0/24");
        scans.fail(failed, "NMAP_FAILED");

        mvc.perform(get("/api/scans/" + done + "/compare/" + done))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("SAME_SCAN"));
        mvc.perform(get("/api/scans/" + done + "/compare/" + failed))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error_code").value("SCAN_NOT_COMPLETE"));
        mvc.perform(get("/api/scans/" + done + "/compare/424242"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error_code").value("NOT_FOUND"));
    }

    @Test
    void notificationsAfterBeforeAndAfter() throws Exception {
        importXml("lab-small.xml");
        List<String> first = events(notifications());
        assertEquals(2, first.size(), first.toString());
        assertTrue(first.contains("SCORE_BELOW_THRESHOLD score"), first.toString());
        assertTrue(first.contains("HIGH_FINDING 192.168.1.1|TELNET_OPEN|23|tcp"), first.toString());

        importXml("lab-small-after.xml");
        List<String> all = events(notifications());
        for (String expected : List.of(
                "SCORE_BELOW_THRESHOLD score",                         // 65 < 70
                "HIGH_FINDING 192.168.1.30|RDP_EXPOSED|3389|tcp",
                "NEW_DEVICE 192.168.1.60",
                "NEW_PORT 192.168.1.30|3389|tcp",
                "FINDING_RESOLVED 192.168.1.1|TELNET_OPEN|23|tcp",
                "FINDING_RESOLVED 192.168.1.1|HTTP_ADMIN_CLEARTEXT|80|tcp")) {
            assertTrue(all.contains(expected), expected + " lipseste din " + all);
        }
        assertEquals(8, all.size(), all.toString());

        // Mesaje gata de afisat, cu titlul din explanations.json (E)
        JsonNode resolved = null;
        for (JsonNode n : notifications()) {
            if (n.get("subject_key").asText().equals("192.168.1.1|TELNET_OPEN|23|tcp")
                    && n.get("event_type").asText().equals("FINDING_RESOLVED")) {
                resolved = n;
            }
        }
        assertTrue(resolved.get("message_ro").asText().startsWith("Rezolvat pe 192.168.1.1"), resolved.toString());
        assertTrue(resolved.get("message_en").asText().contains("port 23/tcp"), resolved.toString());
        assertEquals("progress", resolved.get("category").asText());
        assertFalse(resolved.get("read").asBoolean());
    }

    @Test
    void sameScanTwiceDoesNotDuplicate() throws Exception {
        importXml("lab-small.xml");
        long after = importXml("lab-small-after.xml");
        int count = notificationRepo.countForScan(after);
        notificationService.onScanCompleted(after);
        notificationService.onScanCompleted(after);
        assertEquals(count, notificationRepo.countForScan(after));
    }

    @Test
    void thresholdIsAppliedImmediately() throws Exception {
        importXml("lab-small.xml");
        importXml("lab-small-after.xml");
        long visible = countScoreNotifications();
        assertEquals(2, visible); // 60 si 65 sunt sub 70

        mvc.perform(put("/api/preferences").header("X-CyberQuest-Confirm", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"notification_threshold\":62}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notification_threshold").value(62));
        assertEquals(1, countScoreNotifications()); // doar 60 < 62

        mvc.perform(get("/api/preferences"))
                .andExpect(jsonPath("$.notification_threshold").value(62))
                .andExpect(jsonPath("$.mode").value("family"));
    }

    private long countScoreNotifications() throws Exception {
        long n = 0;
        for (JsonNode x : notifications()) {
            if (x.get("event_type").asText().equals("SCORE_BELOW_THRESHOLD")) {
                n++;
            }
        }
        return n;
    }

    @Test
    void markReadAndUnreadFilter() throws Exception {
        importXml("lab-small.xml");
        JsonNode list = notifications();
        long id = list.get(0).get("id").asLong();

        mvc.perform(post("/api/notifications/" + id + "/read").header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/notifications").param("unread_only", "true"))
                .andExpect(jsonPath("$.length()").value(list.size() - 1));
        mvc.perform(post("/api/notifications/424242/read").header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error_code").value("NOT_FOUND"));
    }

    @Test
    void unrelatedScanIsNotCompared() throws Exception {
        importXml("lab-small.xml");
        importXml("other-network.xml");
        List<String> all = events(notifications());
        assertFalse(all.stream().anyMatch(e -> e.startsWith("NEW_DEVICE") || e.startsWith("NEW_PORT")
                || e.startsWith("FINDING_RESOLVED")), all.toString());
    }

    @Test
    void preferencesSurviveHistoryDeletion() throws Exception {
        mvc.perform(put("/api/preferences").header("X-CyberQuest-Confirm", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"en\"}"))
                .andExpect(status().isOk());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/history")
                        .param("confirm", "true").header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/preferences")).andExpect(jsonPath("$.language").value("en"));
        assertEquals(0, notifications().size());
    }
}
