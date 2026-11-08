package ro.cyberquest.app.auth;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:sqlite:file:auth-test?mode=memory&cache=shared", "cyberquest.network.adapter=mock"})
@AutoConfigureMockMvc
class AuthApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordHasher hasher;
    private static final String PASSWORD = "Test-Local2026!";
    private record Client(MockHttpSession session, String token) { }

    @BeforeEach void cleanAccounts() { jdbc.update("DELETE FROM auth_users"); }

    private Client client() throws Exception {
        var response = mvc.perform(get("/api/auth/session")).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store")).andReturn();
        JsonNode json = mapper.readTree(response.getResponse().getContentAsString());
        return new Client((MockHttpSession) response.getRequest().getSession(false), json.get("csrf_token").asText());
    }

    private ResultActions postAs(String route, Client client, Map<String, String> body) throws Exception {
        return mvc.perform(post("/api/auth/" + route).session(client.session())
                .header("X-CyberQuest-Confirm", "1").header("X-CSRF-Token", client.token())
                .contentType("application/json").content(mapper.writeValueAsBytes(body)));
    }

    private Map<String, String> registration() {
        return Map.of("username", "test_user", "email", "TEST@example.com", "password", PASSWORD);
    }

    @Test void registerPersistsOnlySaltedHashAndRotatesSession() throws Exception {
        Client client = client();
        String originalId = client.session().getId();
        var response = postAs("register", client, registration()).andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.username").value("test_user"))
                .andExpect(jsonPath("$.user.email").value("test@example.com"))
                .andExpect(jsonPath("$.user.password_hash").doesNotExist()).andReturn();
        assertFalse(response.getResponse().getContentAsString().contains(PASSWORD));
        assertNotEquals(originalId, client.session().getId());
        String hash = jdbc.queryForObject("SELECT password_hash FROM auth_users", String.class);
        assertNotEquals(PASSWORD, hash);
        assertTrue(hash.startsWith("pbkdf2-sha256$600000$"));
        assertTrue(hasher.matches(PASSWORD, hash));
        assertFalse(hasher.matches("wrong-password", hash));
        assertFalse(hasher.matches(PASSWORD, "invalid"));
    }

    @Test void loginAndSessionDiscoveryUseSavedUser() throws Exception {
        postAs("register", client(), registration()).andExpect(status().isCreated());
        Client login = client();
        postAs("login", login, Map.of("email", "test@EXAMPLE.com", "password", PASSWORD))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.username").value("test_user"));
        mvc.perform(get("/api/auth/session").session(login.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("test@example.com"));
        mvc.perform(get("/api/auth/session")).andExpect(jsonPath("$.user").isEmpty());
    }

    @Test void invalidCredentialsAreGenericForMissingAndExistingUsers() throws Exception {
        postAs("register", client(), registration()).andExpect(status().isCreated());
        for (String email : new String[] {"test@example.com", "missing@example.com"}) {
            postAs("login", client(), Map.of("email", email, "password", "wrong-password"))
                    .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error_code").value("INVALID_CREDENTIALS"));
        }
    }

    @Test void duplicateEmailAndUsernameDoNotOverwritePassword() throws Exception {
        postAs("register", client(), registration()).andExpect(status().isCreated());
        String hash = jdbc.queryForObject("SELECT password_hash FROM auth_users", String.class);
        postAs("register", client(), Map.of("username", "another_user", "email", "test@example.com", "password", PASSWORD))
                .andExpect(status().isConflict());
        postAs("register", client(), Map.of("username", "test_user", "email", "other@example.com", "password", PASSWORD))
                .andExpect(status().isConflict());
        assertEquals(hash, jdbc.queryForObject("SELECT password_hash FROM auth_users", String.class));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM auth_users", Integer.class));
    }

    @Test void missingCsrfAndExpiredCsrfAreRejected() throws Exception {
        mvc.perform(post("/api/auth/register").header("X-CyberQuest-Confirm", "1")
                .contentType("application/json").content(mapper.writeValueAsBytes(registration())))
                .andExpect(status().isForbidden());
        Client client = client();
        postAs("register", client, registration()).andExpect(status().isCreated());
        postAs("logout", client, Map.of()).andExpect(status().isForbidden()); // token rotated on signup
    }

    @Test void logoutInvalidatesSessionAndKeepsAccount() throws Exception {
        Client client = client();
        var response = postAs("register", client, registration()).andExpect(status().isCreated()).andReturn();
        String token = mapper.readTree(response.getResponse().getContentAsString()).get("csrf_token").asText();
        postAs("logout", new Client(client.session(), token), Map.of()).andExpect(status().isNoContent());
        assertTrue(client.session().isInvalid());
        mvc.perform(get("/api/auth/session")).andExpect(jsonPath("$.user").isEmpty());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM auth_users", Integer.class));
    }

    @Test void serverValidatesPasswordsAndUsesDifferentSalts() throws Exception {
        postAs("register", client(), Map.of("username", "test_user", "email", "test@example.com", "password", "weak"))
                .andExpect(status().isBadRequest());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM auth_users", Integer.class));
        assertNotEquals(hasher.hash(PASSWORD), hasher.hash(PASSWORD));
    }

    @Test void registrationPersistsAndReturnsAccountType() throws Exception {
        Client client = client();
        postAs("register", client, Map.of("username", "test_user", "email", "TEST@example.com",
                "password", PASSWORD, "account_type", "enterprise"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.account_type").value("enterprise"));
        assertEquals("enterprise", jdbc.queryForObject(
                "SELECT account_type FROM auth_users WHERE email='test@example.com'", String.class));
        mvc.perform(get("/api/auth/session").session(client.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.account_type").value("enterprise"));
    }

    @Test void registrationDefaultsAccountTypeForLegacyClients() throws Exception {
        postAs("register", client(), registration())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.account_type").value("family"));
    }

    @Test void invalidAccountTypeIsRejected() throws Exception {
        postAs("register", client(), Map.of("username", "test_user", "email", "test@example.com",
                "password", PASSWORD, "account_type", "admin"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("INVALID_ACCOUNT_INPUT"));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM auth_users", Integer.class));
    }

    @Test void legacyRowsWithoutAccountTypeDefaultToFamily() {
        jdbc.update("INSERT INTO auth_users(username,email,password_hash,created_at) VALUES (?,?,?,?)",
                "legacy_user", "legacy@example.com", hasher.hash(PASSWORD), "2026-01-01T00:00:00Z");
        assertEquals("family", jdbc.queryForObject(
                "SELECT account_type FROM auth_users WHERE email='legacy@example.com'", String.class));
    }
}
