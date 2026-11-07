package ro.cyberquest.app.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * C10: frontend-ul lui D ruleaza in dezvoltare pe Vite 127.0.0.1:5174, cu proxy catre backend.
 * Browserul trimite Origin-ul paginii Vite, deci profilul dev trebuie sa-l accepte; alte origini, nu.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class DevProfileOriginTest {

    @Autowired
    MockMvc mvc;

    @Test
    void viteDevServerOriginIsAcceptedInDevProfile() throws Exception {
        for (String origin : new String[]{"http://127.0.0.1:5174", "http://localhost:5174", "http://localhost:5173"}) {
            mvc.perform(put("/api/preferences").header("Origin", origin).header("Host", "127.0.0.1:8080")
                            .header("X-CyberQuest-Confirm", "1")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"ro\"}"))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void otherOriginsAreStillRefused() throws Exception {
        mvc.perform(put("/api/preferences").header("Origin", "http://127.0.0.1:5175").header("Host", "127.0.0.1:8080")
                        .header("X-CyberQuest-Confirm", "1")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"language\":\"ro\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error_code").value("FORBIDDEN_ORIGIN"));
    }
}
