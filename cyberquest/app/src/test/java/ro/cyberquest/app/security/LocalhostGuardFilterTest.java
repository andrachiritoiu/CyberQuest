package ro.cyberquest.app.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class LocalhostGuardFilterTest {

    @Autowired
    MockMvc mvc;

    @Test
    void foreignHostIsRefused() throws Exception {
        mvc.perform(get("/api/scans/1").header("Host", "evil.com"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("FORBIDDEN_HOST"));
    }

    @Test
    void localHostsAreAccepted() throws Exception {
        mvc.perform(get("/api/network/info").header("Host", "127.0.0.1:8080")).andExpect(status().isOk());
        mvc.perform(get("/api/network/info").header("Host", "localhost:8080")).andExpect(status().isOk());
    }

    @Test
    void crossOriginRequestIsRefused() throws Exception {
        mvc.perform(post("/api/scans/live").header("Origin", "http://evil.com")
                        .header("X-CyberQuest-Confirm", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"target\":\"192.168.1.0/24\",\"confirm\":true}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("FORBIDDEN_ORIGIN"));
    }

    @Test
    void mutatingRequestWithoutConfirmHeaderIsRefused() throws Exception {
        mvc.perform(delete("/api/history").param("confirm", "true"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("CONFIRM_HEADER_REQUIRED"));
    }

    @Test
    void hostNameParsing() {
        assertEquals("localhost", LocalhostGuardFilter.hostName("LocalHost:8080"));
        assertEquals("127.0.0.1", LocalhostGuardFilter.hostName("127.0.0.1"));
        assertEquals("[::1]", LocalhostGuardFilter.hostName("[::1]:8080"));
        assertEquals("", LocalhostGuardFilter.hostName(null));
    }
}
