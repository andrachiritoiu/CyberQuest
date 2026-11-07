package ro.cyberquest.app.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MockApiTest {

    @Autowired
    MockMvc mvc;

    /** Cum trimite UI-ul cererile care modifica ceva. */
    private static MockHttpServletRequestBuilder ui(MockHttpServletRequestBuilder b) {
        return b.header("X-CyberQuest-Confirm", "1");
    }

    @Test
    void scanDetailIsSnakeCase() throws Exception {
        mvc.perform(get("/api/scans/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scan_id").value(1))
                .andExpect(jsonPath("$.network_score").value(60))
                .andExpect(jsonPath("$.most_dangerous.ip").value("192.168.1.1"))
                .andExpect(jsonPath("$.first_fix_code").value("TELNET_OPEN"))
                .andExpect(jsonPath("$.devices[0].mac_masked").value("AA:BB:CC:xx:xx:xx"));
    }

    @Test
    void scanList() throws Exception {
        mvc.perform(get("/api/scans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].scan_id").value(2));
    }

    @Test
    void unknownScanIs404WithErrorCode() throws Exception {
        mvc.perform(get("/api/scans/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error_code").value("NOT_FOUND"))
                .andExpect(jsonPath("$.message_ro").exists())
                .andExpect(jsonPath("$.message_en").exists());
    }

    @Test
    void unknownApiPathIs404Json() throws Exception {
        mvc.perform(get("/api/does-not-exist"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error_code").value("NOT_FOUND"));
    }

    @Test
    void nonNumericIdIs400() throws Exception {
        mvc.perform(get("/api/scans/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("BAD_REQUEST"));
    }

    @Test
    void compareAndTrace() throws Exception {
        mvc.perform(get("/api/scans/1/compare/2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score_delta").value(40))
                .andExpect(jsonPath("$.findings_resolved.length()").value(3));
        mvc.perform(get("/api/scans/2/trace"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scan_id").value(2))
                .andExpect(jsonPath("$.steps.length()").value(6));
    }

    @Test
    void importXmlReturnsScan() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "C:\\fakepath\\V1.xml", "text/xml",
                "<?xml version=\"1.0\"?><nmaprun></nmaprun>".getBytes(StandardCharsets.UTF_8));
        mvc.perform(ui(multipart("/api/scans/import").file(file)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.file").value("V1.xml"))
                .andExpect(jsonPath("$.scan_id").value(1));
    }

    @Test
    void importGarbageIs422() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "V7_broken.xml", "text/xml",
                "this is not xml".getBytes(StandardCharsets.UTF_8));
        mvc.perform(ui(multipart("/api/scans/import").file(file)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error_code").value("PARSE_ERROR"));
    }

    @Test
    void importWithoutFileIs400() throws Exception {
        mvc.perform(ui(multipart("/api/scans/import")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("FILE_REQUIRED"));
    }

    @Test
    void networkInfo() throws Exception {
        mvc.perform(get("/api/network/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subnet").value("192.168.1.0/24"))
                .andExpect(jsonPath("$.ssid").value("RSH-12"))
                .andExpect(jsonPath("$.is_team_hotspot").value(true));
    }

    @Test
    void liveScanPublicIpIsForbidden() throws Exception {
        mvc.perform(ui(post("/api/scans/live")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"8.8.8.8\",\"confirm\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("PUBLIC_IP"));
    }

    @Test
    void liveScanOutOfScopeIsForbidden() throws Exception {
        mvc.perform(ui(post("/api/scans/live")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.50.0/24\",\"confirm\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("OUT_OF_SCOPE"));
    }

    @Test
    void liveScanWithoutConfirmIs400() throws Exception {
        mvc.perform(ui(post("/api/scans/live")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.1.0/24\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("CONFIRM_REQUIRED"));
    }

    @Test
    void liveScanAllowedIs202() throws Exception {
        mvc.perform(ui(post("/api/scans/live")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.1.0/24\",\"confirm\":true}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.scan_id").value(1))
                .andExpect(jsonPath("$.status").value("running"))
                .andExpect(jsonPath("$.target").value("192.168.1.0/24"));
    }

    @Test
    void malformedJsonIs400() throws Exception {
        mvc.perform(ui(post("/api/scans/live")).contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("BAD_REQUEST"));
    }

    @Test
    void explanationFallsBackWhenContentMissing() throws Exception {
        mvc.perform(get("/api/findings/TELNET_OPEN/explanation").param("lang", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("TELNET_OPEN"))
                .andExpect(jsonPath("$.lang").value("en"))
                .andExpect(jsonPath("$.steps").isArray());
        mvc.perform(get("/api/findings/<script>/explanation"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("INVALID_CODE"));
    }

    @Test
    void preferences() throws Exception {
        mvc.perform(get("/api/preferences"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notification_threshold").exists());
        mvc.perform(ui(put("/api/preferences")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notification_threshold\":150}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("INVALID_PREFERENCE"));
    }

    @Test
    void deleteHistoryNeedsConfirm() throws Exception {
        mvc.perform(ui(delete("/api/history")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("CONFIRM_REQUIRED"));
        mvc.perform(ui(delete("/api/history").param("confirm", "true")))
                .andExpect(status().isNoContent());
    }

    @Test
    void notImplementedEndpointsUseErrorFormat() throws Exception {
        mvc.perform(get("/api/reports/1"))
                .andExpect(status().isNotImplemented())
                .andExpect(jsonPath("$.error_code").value("NOT_IMPLEMENTED"));
    }
}
