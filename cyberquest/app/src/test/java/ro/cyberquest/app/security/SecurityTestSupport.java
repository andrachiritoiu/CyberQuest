package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

/** Ajutoare comune pentru bateria A8 (doar cod de test). */
final class SecurityTestSupport {

    /** Captura reala nmap 7.98 a lui A (are <!DOCTYPE nmaprun>); fixtures/validation este inca gol. */
    static final Path REAL_NMAP_XML = Path.of("..", "lab", "before.xml");

    /** Semne ca un raspuns scurge detalii interne. */
    static final List<String> LEAK_MARKERS = List.of("Exception", "\tat ", "at ro.cyberquest", "at java.",
            "at org.springframework", "C:\\", "/home/", "/Users/", "Whitelabel", "trace", "SQLITE_");

    private SecurityTestSupport() {
    }

    static byte[] realNmapXml() throws Exception {
        assumeTrue(Files.isRegularFile(REAL_NMAP_XML), "lab/before.xml lipseste (captura reala nmap a lui A)");
        return Files.readAllBytes(REAL_NMAP_XML);
    }

    static MvcResult upload(MockMvc mvc, String name, byte[] content) throws Exception {
        return mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", name, "text/xml", content))
                        .header("X-CyberQuest-Confirm", "1"))
                .andReturn();
    }

    static int scanCount(MockMvc mvc, ObjectMapper mapper) throws Exception {
        String body = mvc.perform(get("/api/scans")).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body).size();
    }

    static String body(MvcResult r) throws Exception {
        return r.getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    /** Formatul comun de eroare, cu mesaje RO/EN si fara detalii interne. */
    static JsonNode assertCleanError(ObjectMapper mapper, MvcResult r, int status, String code) throws Exception {
        String body = body(r);
        assertEquals(status, r.getResponse().getStatus(), body);
        JsonNode json = mapper.readTree(body);
        assertEquals(code, json.path("error_code").asText(), body);
        assertFalse(json.path("message_ro").asText().isBlank(), body);
        assertFalse(json.path("message_en").asText().isBlank(), body);
        assertNoLeak(body);
        return json;
    }

    static void assertNoLeak(String body) {
        for (String marker : LEAK_MARKERS) {
            assertFalse(body.contains(marker), "raspunsul contine '" + marker + "': " + body);
        }
        String user = System.getProperty("user.name");
        if (user != null && user.length() >= 3) {
            assertFalse(body.contains(user), "raspunsul contine numele utilizatorului: " + body);
        }
        String home = System.getProperty("user.home");
        if (home != null) {
            assertFalse(body.contains(home), "raspunsul contine calea home: " + body);
        }
    }

    static void assertSuccessfulImport(MockMvc mvc, byte[] xml) throws Exception {
        MvcResult r = upload(mvc, "valid.xml", xml);
        assertEquals(201, r.getResponse().getStatus(), body(r));
        assertTrue(body(r).contains("\"status\":\"done\""), body(r));
    }
}
