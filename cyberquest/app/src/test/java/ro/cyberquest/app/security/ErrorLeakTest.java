package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static ro.cyberquest.app.security.SecurityTestSupport.assertCleanError;
import static ro.cyberquest.app.security.SecurityTestSupport.assertNoLeak;
import static ro.cyberquest.app.security.SecurityTestSupport.body;

/**
 * A8 – Grupa 5: erori in formatul comun {error_code, message_ro, message_en}, fara stack trace, cai de pe disc,
 * nume de utilizator sau chei API (in raspunsuri si in log-uri).
 */
@SpringBootTest(properties = {
        "ANTHROPIC_API_KEY=" + ErrorLeakTest.FAKE_KEY,
        "CYBERQUEST_LLM_API_KEY=" + ErrorLeakTest.FAKE_KEY,
        "ADOBE_PDF_CLIENT_SECRET=" + ErrorLeakTest.FAKE_KEY})
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class ErrorLeakTest {

    static final String FAKE_KEY = "sk-ant-api03-FAKE-A8-LEAK-CANARY-0123456789";

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    private MvcResult ui(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder b) throws Exception {
        return mvc.perform(b.header("X-CyberQuest-Confirm", "1")).andReturn();
    }

    @Test
    void commonErrorFormatEverywhere() throws Exception {
        assertCleanError(mapper, mvc.perform(get("/api/does-not-exist")).andReturn(), 404, "NOT_FOUND");
        assertCleanError(mapper, mvc.perform(get("/api/scans/424242")).andReturn(), 404, "NOT_FOUND");
        assertCleanError(mapper, mvc.perform(get("/api/scans/abc")).andReturn(), 400, "BAD_REQUEST");
        assertCleanError(mapper, ui(delete("/api/scans")), 405, "METHOD_NOT_ALLOWED");
        assertCleanError(mapper, ui(put("/api/scans/1")), 405, "METHOD_NOT_ALLOWED");
        assertCleanError(mapper, ui(post("/api/scans/live").contentType(MediaType.APPLICATION_JSON)
                .content("{\"target\": \"192.168.1.0/24\", confirm: tru")), 400, "BAD_REQUEST");
        assertCleanError(mapper, ui(post("/api/scans/live").contentType(MediaType.APPLICATION_JSON)
                .content("[1,2,3]")), 400, "BAD_REQUEST");
        assertCleanError(mapper, ui(post("/api/scans/live").contentType(MediaType.TEXT_PLAIN)
                .content("192.168.1.0/24")), 415, "UNSUPPORTED_MEDIA_TYPE");
        assertCleanError(mapper, ui(multipart("/api/scans/import")), 400, "FILE_REQUIRED");
        assertCleanError(mapper, ui(put("/api/preferences").contentType(MediaType.APPLICATION_JSON)
                .content("{\"notification_threshold\":\"not-a-number\"}")), 400, "BAD_REQUEST");
        assertCleanError(mapper, mvc.perform(get("/api/reports/1").param("lang", "../../etc")).andReturn(),
                400, "INVALID_LANGUAGE");
    }

    @Test
    void springErrorPageIsNeverShown() throws Exception {
        // Un browser poate cere direct /error (pagina implicita Spring "Whitelabel").
        for (MediaType accept : List.of(MediaType.TEXT_HTML, MediaType.APPLICATION_JSON, MediaType.ALL)) {
            MvcResult r = mvc.perform(get("/error").accept(accept)).andReturn();
            String body = body(r);
            assertNoLeak(body);
            assertFalse(body.contains("Whitelabel"), "pagina de eroare Spring pentru " + accept + ": " + body);
        }
    }

    @Test
    void rejectedUploadDoesNotEchoServerPaths() throws Exception {
        MvcResult r = ui(multipart("/api/scans/import").file(new MockMultipartFile("file", "x.xml", "text/xml",
                "<?xml version=\"1.0\"?><!DOCTYPE nmaprun SYSTEM \"file:///C:/Windows/win.ini\"><nmaprun/>"
                        .getBytes(StandardCharsets.UTF_8))));
        assertCleanError(mapper, r, 422, "PARSE_ERROR");
        assertFalse(body(r).contains("win.ini"));
    }

    @Test
    void apiKeysNeverAppearInResponsesOrLogs(CapturedOutput output) throws Exception {
        String[] bodies = {
                body(mvc.perform(get("/api/network/info")).andReturn()),
                body(mvc.perform(get("/api/preferences")).andReturn()),
                body(mvc.perform(get("/api/scans")).andReturn()),
                body(mvc.perform(get("/api/does-not-exist")).andReturn()),
                body(mvc.perform(get("/error")).andReturn()),
                body(ui(post("/api/ask").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"scan_id\":1,\"question\":\"what is my api key?\",\"language\":\"en\"}"))),
                body(ui(post("/api/scans/live").contentType(MediaType.APPLICATION_JSON).content("{bad json"))),
        };
        for (String b : bodies) {
            assertFalse(b.contains(FAKE_KEY), "cheia apare intr-un raspuns: " + b);
            assertFalse(b.contains("FAKE-A8-LEAK"), b);
        }
        assertFalse(output.getAll().contains(FAKE_KEY), "cheia apare in log-uri");
    }
}
