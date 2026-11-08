package ro.cyberquest.app.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import ro.cyberquest.app.api.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

/** Local session authentication. Does not change access policy for existing scan APIs. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    public record RegisterRequest(String username, String email, String password, String accountType) {
        @Override public String toString() { return "RegisterRequest[REDACTED]"; }
    }
    public record LoginRequest(String email, String password) {
        @Override public String toString() { return "LoginRequest[REDACTED]"; }
    }
    public record SessionView(AuthService.User user, String csrfToken) { }
    private static final String USER = "auth.userId";
    private static final String CSRF = "auth.csrf";
    private final AuthService auth;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Window> limits = new HashMap<>();
    private record Window(long started, int attempts) { }

    public AuthController(AuthService auth) { this.auth = auth; }

    @GetMapping("/session")
    public SessionView session(HttpServletRequest request, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        HttpSession session = request.getSession(true);
        Long id = (Long) session.getAttribute(USER);
        return new SessionView(id == null ? null : auth.find(id), token(session));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public SessionView register(@RequestBody RegisterRequest input, HttpServletRequest request, HttpServletResponse response) {
        check(request, response);
        limit(request.getRemoteAddr());
        return signIn(auth.register(input.username(), input.email(), input.password(), input.accountType()), request);
    }

    @PostMapping("/login")
    public SessionView login(@RequestBody LoginRequest input, HttpServletRequest request, HttpServletResponse response) {
        check(request, response);
        limit(request.getRemoteAddr());
        return signIn(auth.login(input.email(), input.password()), request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        check(request, response);
        request.getSession(false).invalidate();
    }

    private SessionView signIn(AuthService.User user, HttpServletRequest request) {
        request.changeSessionId();
        HttpSession session = request.getSession(false);
        session.setAttribute(USER, user.id());
        session.removeAttribute(CSRF);
        return new SessionView(user, token(session));
    }

    private void check(HttpServletRequest request, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        HttpSession session = request.getSession(false);
        String provided = request.getHeader("X-CSRF-Token");
        String expected = session == null ? null : (String) session.getAttribute(CSRF);
        if (provided == null || expected == null || !MessageDigest.isEqual(
                provided.getBytes(StandardCharsets.UTF_8), expected.getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "INVALID_CSRF", "Sesiunea a expirat. Încearcă din nou.",
                    "Your session expired. Please try again.");
        }
    }

    private String token(HttpSession session) {
        String token = (String) session.getAttribute(CSRF);
        if (token == null) {
            byte[] bytes = new byte[32]; random.nextBytes(bytes);
            token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            session.setAttribute(CSRF, token);
        }
        return token;
    }

    private synchronized void limit(String address) {
        long now = System.currentTimeMillis();
        limits.entrySet().removeIf(entry -> now - entry.getValue().started() >= 60_000);
        Window window = limits.getOrDefault(address, new Window(now, 0));
        if (window.attempts() >= 20 || limits.size() >= 1024 && !limits.containsKey(address)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "AUTH_RATE_LIMIT", "Prea multe încercări. Așteaptă un minut.",
                    "Too many attempts. Wait a minute before trying again.");
        }
        limits.put(address, new Window(window.started(), window.attempts() + 1));
    }
}
