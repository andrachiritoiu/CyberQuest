package ro.cyberquest.app.eml;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import ro.cyberquest.app.history.ScanRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

/**
 * C12: POST /api/eml/analyze. Fixturile sunt generate aici, doar cu domenii rezervate si nume inventate.
 * Fiecare context Spring de test are propria baza SQLite in target/ (config/application.properties).
 */
@SpringBootTest
@AutoConfigureMockMvc
class EmlApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    ScanRepository scans;

    @Autowired
    EmlAuditRepository emlAudit;

    @Autowired
    JdbcTemplate jdbc;

    static final String PHISHING = """
            Return-Path: <bounce@bulk.example.net>
            Received: from unknown (HELO mailer.example.net) (203.0.113.7) by mx.example.org; Mon, 2 Nov 2026 10:00:00 +0000
            Authentication-Results: mx.example.org; spf=fail smtp.mailfrom=bulk.example.net; dkim=none;
             dmarc=fail header.from=example-bank.test
            From: "Example Bank" <securitate@example-bank.test>
            Reply-To: <recuperare@example.invalid>
            To: <ion.ionescu@example.org>
            Subject: =?UTF-8?Q?Urgent:_contul_t=C4=83u_va_fi_blocat?=
            Date: Mon, 2 Nov 2026 10:00:00 +0000
            MIME-Version: 1.0
            Content-Type: multipart/mixed; boundary="b1"

            --b1
            Content-Type: text/html; charset=utf-8

            <p>Bună ziua,</p><p>Contul tău va fi blocat. Verifică imediat datele:</p>
            <p><a href="https://login.example.invalid/x?u=1">example-bank.test</a></p>
            <a href="http://192.0.2.15/plata">Plătește</a>
            --b1
            Content-Type: application/octet-stream
            Content-Disposition: attachment; filename="factura.pdf.exe"
            Content-Transfer-Encoding: base64

            TVotU0VDUkVULVBBWUxPQUQ=
            --b1--
            """;

    static final String LEGIT = """
            Return-Path: <bounce@mail.example.com>
            Received: from mail.example.com by mx.example.org; Mon, 2 Nov 2026 10:00:01 +0000
            Authentication-Results: mx.example.org; spf=pass smtp.mailfrom=mail.example.com;
             dkim=pass header.d=example.com; dmarc=pass header.from=example.com
            From: Echipa Exemplu <noreply@example.com>
            Reply-To: suport@example.com
            To: ana.popescu@example.org
            Subject: Factura lunară
            Date: Mon, 2 Nov 2026 10:00:00 +0000
            MIME-Version: 1.0
            Content-Type: text/html; charset=utf-8

            <p>Bună, Ana!</p>
            <p>Factura este disponibilă în <a href="https://www.example.com/cont">www.example.com</a>.</p>
            """;

    static byte[] eml(String text) {
        return text.replace("\n", "\r\n").getBytes(StandardCharsets.UTF_8);
    }

    /** Semne ca un raspuns scurge detalii interne (ca in bateria A8). */
    static final List<String> LEAK_MARKERS = List.of("Exception", "\tat ", "at ro.cyberquest", "at java.",
            "C:\\", "/home/", "/Users/", "Whitelabel", "SQLITE_", "target/", "data/");

    @BeforeEach
    void clean() {
        scans.deleteAll(); // goleste si eml_audit_events
    }

    private MockHttpServletRequestBuilder upload(byte[] content) {
        return multipart("/api/eml/analyze")
                .file(new MockMultipartFile("file", "mesaj.eml", "message/rfc822", content))
                .header("X-CyberQuest-Confirm", "1");
    }

    private MvcResult analyze(byte[] content) throws Exception {
        return mvc.perform(upload(content)).andReturn();
    }

    private static String body(MvcResult r) throws Exception {
        return r.getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    private JsonNode ok(MvcResult r) throws Exception {
        assertEquals(200, r.getResponse().getStatus(), body(r));
        return mapper.readTree(body(r));
    }

    private static List<String> clueCodes(JsonNode json) {
        List<String> codes = new ArrayList<>();
        json.path("clues").forEach(c -> codes.add(c.path("code").asText()));
        return codes;
    }

    private void assertCleanError(MvcResult r, int status, String code) throws Exception {
        String body = body(r);
        assertEquals(status, r.getResponse().getStatus(), body);
        JsonNode json = mapper.readTree(body);
        assertEquals(code, json.path("error_code").asText(), body);
        assertFalse(json.path("message_ro").asText().isBlank(), body);
        assertFalse(json.path("message_en").asText().isBlank(), body);
        assertEquals(3, json.size(), "doar error_code, message_ro, message_en: " + body);
        for (String marker : LEAK_MARKERS) {
            assertFalse(body.contains(marker), "raspunsul contine '" + marker + "': " + body);
        }
        String home = System.getProperty("user.home");
        assertFalse(home != null && body.contains(home), body);
    }

    private static String sha256(byte[] data) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
    }

    // ------------------------------------------------------------------ 1

    @Test
    void phishingReturnsCluesAndLimitationsWithoutBodyUrlsOrAddresses() throws Exception {
        MvcResult r = analyze(eml(PHISHING));
        JsonNode json = ok(r);
        String body = body(r);

        assertEquals(List.of("ATTACHMENT_RISKY_TYPE", "DMARC_FAIL", "LINK_DISPLAY_MISMATCH", "LINK_IP_ADDRESS",
                "FROM_REPLYTO_MISMATCH", "PRESSURE_LANGUAGE", "PRESSURE_LANGUAGE", "PRESSURE_LANGUAGE", "SPF_FAIL",
                "FROM_RETURNPATH_MISMATCH", "LINK_NON_HTTPS"), clueCodes(json));
        JsonNode first = json.path("clues").get(0);
        assertEquals("high", first.path("strength").asText());
        assertEquals("factura.pdf.exe", first.path("evidence").asText());
        assertFalse(first.path("explanation_ro").asText().isBlank());
        assertFalse(first.path("explanation_en").asText().isBlank());

        JsonNode headers = json.path("headers");
        assertEquals("s***@example-bank.test", headers.path("from").asText());
        assertEquals("r***@example.invalid", headers.path("reply_to").asText());
        assertEquals("b***@bulk.example.net", headers.path("return_path").asText());
        assertEquals("Urgent: contul tău va fi blocat", headers.path("subject").asText());
        assertEquals("Mon, 2 Nov 2026 10:00:00 +0000", headers.path("date").asText());
        assertEquals(1, headers.path("received_hops").asInt());

        assertEquals("example-bank[.]test", json.path("links").get(0).path("display_domain").asText());
        assertEquals("login[.]example[.]invalid", json.path("links").get(0).path("target_domain_defanged").asText());
        assertTrue(json.path("links").get(0).path("mismatch").asBoolean());
        assertEquals(3, json.path("links").get(0).size(), "doar display_domain, target_domain_defanged, mismatch");

        JsonNode attachment = json.path("attachments").get(0);
        assertEquals("factura.pdf.exe", attachment.path("filename_sanitized").asText());
        assertEquals("application/octet-stream", attachment.path("declared_type").asText());
        assertEquals(17, attachment.path("size").asLong()); // "MZ-SECRET-PAYLOAD", estimat fara decodare

        assertEquals("fail", json.path("authentication").path("spf").asText());
        assertEquals("none", json.path("authentication").path("dkim").asText());
        assertEquals("fail", json.path("authentication").path("dmarc").asText());

        assertTrue(json.path("limitations").size() >= 4);
        json.path("limitations").forEach(l -> {
            assertFalse(l.path("ro").asText().isBlank());
            assertFalse(l.path("en").asText().isBlank());
        });

        for (String forbidden : List.of("http://", "https://", "/x?u=1", "/plata", "securitate@", "recuperare@",
                "bounce@", "ion.ionescu", "Bună ziua", "Verifică", "TVotU0VDUkVU", "SECRET", "<p>", "<a ",
                "is_phishing", "verdict\"", "risk_score")) {
            assertFalse(body.contains(forbidden), forbidden + " in " + body);
        }
    }

    // ------------------------------------------------------------------ 2

    @Test
    void legitimateMessageHasNoStrongClues() throws Exception {
        JsonNode json = ok(analyze(eml(LEGIT)));
        json.path("clues").forEach(c -> assertFalse("high".equals(c.path("strength").asText()), c.toString()));
        assertEquals(0, json.path("clues").size(), json.toString());
        assertEquals("pass", json.path("authentication").path("dmarc").asText());
        assertEquals(4, json.path("limitations").size());
        assertEquals("n***@example.com", json.path("headers").path("from").asText());
    }

    // ------------------------------------------------------------------ 3

    @Test
    void unusableFilesGiveCleanErrors() throws Exception {
        assertCleanError(analyze(new byte[0]), 422, "EML_EMPTY");
        assertCleanError(analyze(" \r\n".getBytes(StandardCharsets.US_ASCII)), 422, "EML_EMPTY");
        assertCleanError(analyze("Lista de cumpărături:\nlapte\n".getBytes(StandardCharsets.UTF_8)), 422, "EML_INVALID");
        assertCleanError(analyze(new ClassPathResource("xml/lab-small.xml").getContentAsByteArray()), 422, "EML_INVALID");

        byte[] big = new byte[1024 * 1024 + 1];
        java.util.Arrays.fill(big, (byte) 'a');
        byte[] head = eml("From: a@example.com\nSubject: Mare\n\n");
        System.arraycopy(head, 0, big, 0, head.length);
        assertCleanError(analyze(big), 413, "EML_TOO_LARGE");

        assertCleanError(mvc.perform(multipart("/api/eml/analyze").header("X-CyberQuest-Confirm", "1")).andReturn(),
                400, "FILE_REQUIRED");
        assertEquals(0, emlAudit.list().size(), "fisierele refuzate nu se auditeaza");
    }

    // ------------------------------------------------------------------ 4

    @Test
    void localhostGuardStillApplies() throws Exception {
        MvcResult noConfirm = mvc.perform(multipart("/api/eml/analyze")
                .file(new MockMultipartFile("file", "m.eml", "message/rfc822", eml(LEGIT)))).andReturn();
        assertCleanError(noConfirm, 403, "CONFIRM_HEADER_REQUIRED");

        assertCleanError(mvc.perform(upload(eml(LEGIT)).header("Host", "evil.com")).andReturn(), 403, "FORBIDDEN_HOST");
        assertCleanError(mvc.perform(upload(eml(LEGIT)).header("Origin", "http://evil.com")).andReturn(),
                403, "FORBIDDEN_ORIGIN");
        assertEquals(0, emlAudit.list().size());
    }

    // ------------------------------------------------------------------ 5

    @Test
    void auditHasExactlyOneMinimalEventWithoutAddressesOrContent() throws Exception {
        byte[] input = eml(PHISHING);
        JsonNode json = ok(analyze(input));

        List<EmlAuditRepository.Event> events = emlAudit.list();
        assertEquals(1, events.size());
        EmlAuditRepository.Event e = events.get(0);
        assertEquals("EML_ANALYZED", e.step());
        assertFalse(e.ts().isBlank());
        JsonNode detail = mapper.readTree(e.detailJson());
        assertEquals(input.length, detail.path("size_bytes").asInt());
        assertEquals(sha256(input), detail.path("sha256").asText());
        assertEquals(json.path("clues").size(), detail.path("clues").asInt());
        assertEquals(3, detail.size(), "doar dimensiune, hash si numar de indicii: " + e.detailJson());
        for (String forbidden : List.of("@", "example", "Urgent", "factura", "http", "Bank")) {
            assertFalse(e.detailJson().contains(forbidden), forbidden + " in " + e.detailJson());
        }

        // tabela de audit a scanarilor nu se atinge
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM audit_events", Integer.class));
    }

    // ------------------------------------------------------------------ 6

    @Test
    void deleteHistoryRemovesEmlEvents() throws Exception {
        ok(analyze(eml(PHISHING)));
        ok(analyze(eml(LEGIT)));
        assertEquals(2, emlAudit.list().size());

        MvcResult r = mvc.perform(delete("/api/history").param("confirm", "true").header("X-CyberQuest-Confirm", "1"))
                .andReturn();
        assertEquals(204, r.getResponse().getStatus(), body(r));
        assertEquals(0, emlAudit.list().size());
    }

    // ------------------------------------------------------------------ 7

    @Test
    void analysisDoesNotChangeScansScoresOrNotifications() throws Exception {
        MvcResult imported = mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", "lab-small.xml", "text/xml",
                                new ClassPathResource("xml/lab-small.xml").getContentAsByteArray()))
                        .header("X-CyberQuest-Confirm", "1"))
                .andReturn();
        assertEquals(201, imported.getResponse().getStatus(), body(imported));
        long id = mapper.readTree(body(imported)).path("scan_id").asLong();

        String scansBefore = body(mvc.perform(get("/api/scans")).andReturn());
        String scanBefore = body(mvc.perform(get("/api/scans/" + id)).andReturn());
        String notificationsBefore = body(mvc.perform(get("/api/notifications")).andReturn());
        int auditBefore = jdbc.queryForObject("SELECT COUNT(*) FROM audit_events", Integer.class);

        ok(analyze(eml(PHISHING)));

        assertEquals(scansBefore, body(mvc.perform(get("/api/scans")).andReturn()));
        assertEquals(scanBefore, body(mvc.perform(get("/api/scans/" + id)).andReturn()));
        assertEquals(notificationsBefore, body(mvc.perform(get("/api/notifications")).andReturn()));
        assertEquals(auditBefore, jdbc.queryForObject("SELECT COUNT(*) FROM audit_events", Integer.class));
        assertEquals(1, mapper.readTree(scansBefore).size());
    }

    // ------------------------------------------------------------------ 8

    @Test
    void sameFileTwiceGivesSameResponseAndTwoAuditEvents() throws Exception {
        byte[] input = eml(PHISHING);
        MvcResult first = analyze(input);
        MvcResult second = analyze(input);
        ok(first);
        ok(second);
        assertEquals(body(first), body(second));

        List<EmlAuditRepository.Event> events = emlAudit.list();
        assertEquals(2, events.size());
        assertEquals(mapper.readTree(events.get(0).detailJson()), mapper.readTree(events.get(1).detailJson()));
    }
}
