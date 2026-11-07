package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import ro.cyberquest.app.api.ErrorResponse;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Protectie pentru un server pe localhost (folosit si de A14):
 * <ul>
 *   <li>Host trebuie sa fie localhost sau 127.0.0.1 (blocheaza DNS rebinding);</li>
 *   <li>pe /api/**, daca exista Origin, trebuie sa fie aceeasi origine (sau una din cyberquest.security.extra-origins);</li>
 *   <li>POST/PUT/PATCH/DELETE pe /api/** cer antetul X-CyberQuest-Confirm: 1. Un antet propriu forteaza
 *       preflight CORS, deci o pagina straina nu poate trimite cererea.</li>
 * </ul>
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class LocalhostGuardFilter extends OncePerRequestFilter {

    public static final String CONFIRM_HEADER = "X-CyberQuest-Confirm";
    private static final Set<String> LOCAL_HOSTS = Set.of("localhost", "127.0.0.1");
    private static final Set<String> MUTATING = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final ObjectMapper mapper;
    private final Set<String> extraOrigins;

    public LocalhostGuardFilter(ObjectMapper mapper,
                                @Value("${cyberquest.security.extra-origins:}") String extraOrigins) {
        this.mapper = mapper;
        this.extraOrigins = new HashSet<>();
        Arrays.stream(extraOrigins.split(","))
                .map(s -> s.trim().toLowerCase(Locale.ROOT))
                .filter(s -> !s.isEmpty())
                .forEach(this.extraOrigins::add);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {

        // HTTP/1.1 cere Host; fara el (ex. MockMvc) folosim numele serverului, derivat tot din cerere.
        String host = req.getHeader("Host") != null ? hostName(req.getHeader("Host"))
                : req.getServerName().toLowerCase(Locale.ROOT);
        if (!LOCAL_HOSTS.contains(host)) {
            deny(res, "FORBIDDEN_HOST",
                    "Aplicația acceptă cereri doar de pe acest calculator (localhost).",
                    "The application only accepts requests from this computer (localhost).");
            return;
        }

        if (req.getRequestURI().startsWith("/api/")) {
            String origin = req.getHeader("Origin");
            if (origin != null && !isAllowedOrigin(origin, req.getLocalPort())) {
                deny(res, "FORBIDDEN_ORIGIN",
                        "Cererea vine de pe alt site și a fost blocată.",
                        "The request comes from another site and was blocked.");
                return;
            }
            if (MUTATING.contains(req.getMethod()) && !"1".equals(req.getHeader(CONFIRM_HEADER))) {
                deny(res, "CONFIRM_HEADER_REQUIRED",
                        "Cererea nu vine din aplicația CyberQuest și a fost blocată.",
                        "The request did not come from the CyberQuest app and was blocked.");
                return;
            }
        }

        chain.doFilter(req, res);
    }

    /** Portul optional din Host: doar ":" urmat de 1-5 cifre. */
    private static final java.util.regex.Pattern PORT = java.util.regex.Pattern.compile("^(:\\d{1,5})?$");

    /**
     * "localhost:8080" -> "localhost"; "[::1]:8080" -> "[::1]" (refuzat).
     * Un Host malformat ("localhost:8080.evil.com", "127.0.0.1:8080@evil.com", "localhost:evil") devine ""
     * si este refuzat: dupa nume poate urma doar un port numeric.
     */
    static String hostName(String host) {
        if (host == null) {
            return "";
        }
        String h = host.trim().toLowerCase(Locale.ROOT);
        String name;
        String rest;
        if (h.startsWith("[")) {
            int end = h.indexOf(']');
            if (end < 0) {
                return "";
            }
            name = h.substring(0, end + 1);
            rest = h.substring(end + 1);
        } else {
            int colon = h.indexOf(':');
            name = colon < 0 ? h : h.substring(0, colon);
            rest = colon < 0 ? "" : h.substring(colon);
        }
        return PORT.matcher(rest).matches() ? name : "";
    }

    private boolean isAllowedOrigin(String origin, int localPort) {
        String o = origin.trim().toLowerCase(Locale.ROOT);
        if (extraOrigins.contains(o)) {
            return true;
        }
        for (String host : LOCAL_HOSTS) {
            if (o.equals("http://" + host + ":" + localPort) || (localPort == 80 && o.equals("http://" + host))) {
                return true;
            }
        }
        return false;
    }

    private void deny(HttpServletResponse res, String code, String ro, String en) throws IOException {
        res.setStatus(HttpServletResponse.SC_FORBIDDEN);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding(StandardCharsets.UTF_8.name());
        mapper.writeValue(res.getOutputStream(), new ErrorResponse(code, ro, en));
    }
}
