package ro.cyberquest.app.auth;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import java.time.Instant;
import java.util.Locale;

@Service
public class AuthService {
    /** This DTO never contains password material. */
    public record User(long id, String username, String email) { }
    private record Stored(User user, String hash) { }
    private final JdbcTemplate jdbc;
    private final PasswordHasher passwords;
    private final String dummyHash;

    public AuthService(JdbcTemplate jdbc, PasswordHasher passwords) {
        this.jdbc = jdbc;
        this.passwords = passwords;
        this.dummyHash = passwords.hash(java.util.UUID.randomUUID().toString());
    }

    public User register(String username, String email, String password) {
        if (username == null || !username.matches("[A-Za-z0-9_-]{3,30}")) {
            throw bad("Folosește un nume de 3–30 de caractere.", "Use a username of 3–30 letters, numbers, underscores or hyphens.");
        }
        String normalized = email(email);
        if (password == null || password.length() < 12 || password.length() > 256
                || !password.matches("(?s).*[a-z].*") || !password.matches("(?s).*[A-Z].*")
                || !password.matches("(?s).*[0-9].*") || !password.matches("(?s).*[^A-Za-z0-9\\s].*")) {
            throw bad("Parola trebuie să aibă 12–256 caractere, litere mici și mari, o cifră și un simbol.",
                    "Use 12–256 characters, uppercase and lowercase letters, a number and a symbol.");
        }
        int inserted = jdbc.update("INSERT INTO auth_users(username,email,password_hash,created_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",
                username, normalized, passwords.hash(password), Instant.now().toString());
        if (inserted == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "ACCOUNT_EXISTS", "Numele sau adresa de email este deja folosită.",
                    "That username or email is already in use.");
        }
        return byEmail(normalized).user();
    }

    public User login(String email, String password) {
        String normalized = email(email);
        if (password == null || password.isEmpty() || password.length() > 256) throw invalidCredentials();
        Stored stored = byEmail(normalized);
        boolean valid = passwords.matches(password, stored == null ? dummyHash : stored.hash());
        if (stored == null || !valid) throw invalidCredentials();
        return stored.user();
    }

    public User find(long id) {
        var users = jdbc.query("SELECT id,username,email FROM auth_users WHERE id=?",
                (row, index) -> new User(row.getLong("id"), row.getString("username"), row.getString("email")), id);
        return users.isEmpty() ? null : users.getFirst();
    }

    private Stored byEmail(String email) {
        var users = jdbc.query("SELECT id,username,email,password_hash FROM auth_users WHERE email=?",
                (row, index) -> new Stored(new User(row.getLong("id"), row.getString("username"), row.getString("email")),
                        row.getString("password_hash")), email);
        return users.isEmpty() ? null : users.getFirst();
    }

    private static String email(String email) {
        if (email == null || email.length() > 254 || !email.trim().matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw bad("Introdu o adresă de email validă.", "Enter a valid email address.");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email sau parolă incorectă.", "Invalid email or password.");
    }

    private static ApiException bad(String ro, String en) {
        return ApiException.badRequest("INVALID_ACCOUNT_INPUT", ro, en);
    }
}
