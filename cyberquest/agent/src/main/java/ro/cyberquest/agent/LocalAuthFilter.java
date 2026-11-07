package ro.cyberquest.agent;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class LocalAuthFilter extends OncePerRequestFilter {
    private final byte[] token;

    public LocalAuthFilter(@Value("${agent.token:}") String token) {
        if (token.length() < 32 || token.length() > 512 || token.chars().anyMatch(Character::isWhitespace)) {
            throw new IllegalArgumentException("Set CYBERQUEST_AGENT_TOKEN to a random token of 32-512 non-whitespace characters.");
        }
        this.token = token.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                   FilterChain chain) throws IOException, ServletException {
        String host = request.getHeader("Host");
        if (!"127.0.0.1:8765".equals(host) && !"localhost:8765".equals(host)) {
            response.sendError(403);
            return;
        }
        // No browser origins are supported before a deliberate pairing/CORS design exists.
        if (request.getHeader("Origin") != null) {
            response.sendError(403);
            return;
        }
        if (!("GET".equals(request.getMethod()) && "/api/local/health".equals(request.getRequestURI()))) {
            String supplied = request.getHeader("X-Agent-Token");
            if (supplied == null || supplied.length() > 512
                    || !MessageDigest.isEqual(token, supplied.getBytes(StandardCharsets.UTF_8))) {
                response.sendError(401);
                return;
            }
        }
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Content-Type-Options", "nosniff");
        chain.doFilter(request, response);
    }
}
