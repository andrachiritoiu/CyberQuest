package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import ro.cyberquest.app.history.ScanRepository;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static ro.cyberquest.app.security.SecurityTestSupport.assertCleanError;
import static ro.cyberquest.app.security.SecurityTestSupport.body;
import static ro.cyberquest.app.security.SecurityTestSupport.upload;

/**
 * A8 – Grupa 2: text nesigur din XML (hostname, product, version, http-title).
 * Fisierul ostil se genereaza in test din xml/lab-small.xml; nimic periculos nu e comis in repo.
 */
@SpringBootTest
@AutoConfigureMockMvc
class UntrustedTextTest {

    /** Limita rezonabila pentru un camp text afisat (hostname, banner, titlu). */
    static final int MAX_FIELD_LENGTH = 1024;

    private static final List<String> TABLES = List.of("scans", "devices", "ports", "findings", "notifications",
            "audit_events", "preferences");

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    ScanRepository scans;

    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    /** Valoarea pusa intr-un atribut XML (escapata XML, ca in nmap real). */
    private static String attr(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    /** lab-small.xml cu hostname, product, version si http-title inlocuite. */
    private static String hostile(String hostname, String product, String version, String title) throws Exception {
        String xml = new String(new ClassPathResource("xml/lab-small.xml").getContentAsByteArray(), StandardCharsets.UTF_8);
        String out = xml
                .replace("&lt;b&gt;router&lt;/b&gt;-sufragerie-ăîșț", hostname)
                .replace("product=\"OpenSSH\"", "product=\"" + product + "\"")
                .replace("version=\"8.9\"", "version=\"" + version + "\"")
                .replace("output=\"Admin Login\"", "output=\"" + title + "\"");
        assertNotEquals(xml, out);
        return out;
    }

    private JsonNode importAndRead(String xml) throws Exception {
        MvcResult r = upload(mvc, "hostile.xml", xml.getBytes(StandardCharsets.UTF_8));
        assertEquals(201, r.getResponse().getStatus(), body(r));
        long id = mapper.readTree(body(r)).get("scan_id").asLong();
        String detail = body(mvc.perform(get("/api/scans/" + id)).andReturn());
        return mapper.readTree(detail);
    }

    private void assertTablesIntact() {
        for (String t : TABLES) {
            Integer exists = jdbc.queryForObject("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?",
                    Integer.class, t);
            assertEquals(1, exists, "tabela lipsa dupa import: " + t);
        }
    }

    @Test
    void htmlAndScriptPayloadsAreReturnedAsPlainStrings() throws Exception {
        String script = "<script>alert(1)</script>";
        String img = "<img src=x onerror=alert(1)>";
        String sql = "\"; DROP TABLE scans;--";
        JsonNode scan = importAndRead(hostile(attr(script), attr(img), attr(sql), attr(script + img)));

        JsonNode router = scan.get("devices").get(0);
        assertEquals(script, router.get("hostname").asText());
        JsonNode ssh = router.get("ports").get(0);
        assertEquals(img, ssh.get("product").asText());
        assertEquals(sql, ssh.get("version").asText());
        JsonNode http = router.get("ports").get(2);
        assertEquals(script + img, http.get("title").asText());

        assertTablesIntact();
        assertEquals(1, scans.list().size());
        // Detaliul se poate citi din nou (nimic stricat in result_json).
        assertEquals(200, mvc.perform(get("/api/scans/" + scan.get("scan_id").asLong())).andReturn().getResponse().getStatus());
    }

    @Test
    void sqlInjectionPayloadDoesNotTouchTheDatabase() throws Exception {
        String sql = "x'); DROP TABLE scans; DELETE FROM findings; --";
        JsonNode scan = importAndRead(hostile(attr(sql), attr(sql), attr(sql), attr(sql)));
        assertEquals(sql, scan.get("devices").get(0).get("hostname").asText());
        assertTablesIntact();
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM findings", Integer.class) > 0);
        String stored = jdbc.queryForObject("SELECT hostname FROM devices WHERE ip = '192.168.1.1'", String.class);
        assertEquals(sql, stored, "valoarea e salvata ca date, prin parametri");
    }

    @Test
    void illegalControlCharactersAreRefusedControlled() throws Exception {
        // \u0000 si \u001b nu sunt caractere XML 1.0 valide (nici ca &#x..;): refuz controlat, nu 500.
        for (String bad : new String[]{"a\u0000b", "a\u001b[31mred", "a&#x0;b", "a&#x1b;[2J"}) {
            int before = scans.list().size();
            MvcResult r = upload(mvc, "ctrl.xml", hostile(bad, "p", "v", "t").getBytes(StandardCharsets.UTF_8));
            assertCleanError(mapper, r, 422, "PARSE_ERROR");
            assertEquals(before, scans.list().size());
        }
    }

    @Test
    void legalWhitespaceControlsAreEscapedInJson() throws Exception {
        MvcResult r = upload(mvc, "ws.xml", hostile("a&#9;b&#10;c&#13;d", "p", "v", "t").getBytes(StandardCharsets.UTF_8));
        assertEquals(201, r.getResponse().getStatus(), body(r));
        String json = body(mvc.perform(get("/api/scans/" + mapper.readTree(body(r)).get("scan_id").asLong())).andReturn());
        // JSON-ul nu contine caractere de control brute: Jackson le scrie ca secvente escapate.
        assertFalse(json.chars().anyMatch(c -> c < 0x20), "caractere de control brute in JSON");
    }

    @Test
    void veryLongTextIsLimited() throws Exception {
        String longText = "A".repeat(100_000);
        JsonNode scan = importAndRead(hostile(longText, longText, longText, longText));
        JsonNode router = scan.get("devices").get(0);
        assertTrue(router.get("hostname").asText().length() <= MAX_FIELD_LENGTH,
                "hostname de " + router.get("hostname").asText().length() + " caractere");
        JsonNode ssh = router.get("ports").get(0);
        assertTrue(ssh.get("product").asText().length() <= MAX_FIELD_LENGTH,
                "product de " + ssh.get("product").asText().length() + " caractere");
        assertTrue(router.get("ports").get(2).get("title").asText().length() <= MAX_FIELD_LENGTH, "title");
        assertTablesIntact();
    }

    @Test
    void fullMacNeverLeavesTheParser() throws Exception {
        // lab-small.xml contine MAC-urile complete AA:BB:CC:DD:EE:FF si 11-22-33-44-55-66.
        MvcResult r = upload(mvc, "mac.xml", new ClassPathResource("xml/lab-small.xml").getContentAsByteArray());
        assertEquals(201, r.getResponse().getStatus());
        long id = mapper.readTree(body(r)).get("scan_id").asLong();

        List<String> full = List.of("DD:EE:FF", "dd:ee:ff", "44-55-66", "44:55:66");
        String detail = body(mvc.perform(get("/api/scans/" + id)).andReturn());
        String trace = body(mvc.perform(get("/api/scans/" + id + "/trace")).andReturn());
        String resultJson = jdbc.queryForObject("SELECT result_json FROM scans WHERE id = ?", String.class, id);
        String rawXml = jdbc.queryForObject("SELECT raw_xml FROM scans WHERE id = ?", String.class, id);
        for (String f : full) {
            assertFalse(detail.contains(f), "MAC complet in GET /api/scans/{id}");
            assertFalse(trace.contains(f), "MAC complet in trace");
            assertFalse(resultJson.contains(f), "MAC complet in result_json");
            assertFalse(rawXml.contains(f), "MAC complet in raw_xml salvat");
        }
        assertTrue(detail.contains("AA:BB:CC:xx:xx:xx"));
    }
}
