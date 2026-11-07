package ro.cyberquest.app.content;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Citeste content/explanations.json (scris de E). Fisierul se reciteste cand se schimba pe disc,
 * deci E poate livra textele treptat fara restart. Daca un cod lipseste, intoarce un text implicit.
 *
 * <p>TODO(confirm cu E): schema exacta (E1). Acceptam doua forme:
 * <pre>
 * [ {"code": "TELNET_OPEN", "lang": "ro", "title": "...", "explanation": "...", "steps": [...], "references": [...]}, ... ]
 * { "TELNET_OPEN": { "ro": {"title": ..., ...}, "en": {...} }, ... }
 * </pre>
 */
@Service
public class ExplanationService {

    private static final Logger log = LoggerFactory.getLogger(ExplanationService.class);

    public record Explanation(String code, String lang, String title, String explanation,
                              List<String> steps, List<String> references, boolean fallback) {
    }

    private final ObjectMapper mapper;
    private final List<Path> candidates;

    private Path loadedFrom;
    private long loadedModified = -1;
    private JsonNode root;

    public ExplanationService(ObjectMapper mapper, @Value("${cyberquest.content-dir:content}") String contentDir) {
        this.mapper = mapper;
        Path dir = Path.of(contentDir);
        this.candidates = List.of(dir.resolve("explanations.json"), Path.of("..").resolve(dir).resolve("explanations.json"));
    }

    public Explanation get(String code, String lang) {
        String l = "en".equals(lang) ? "en" : "ro";
        JsonNode entry = find(code, l);
        if (entry == null) {
            return fallback(code, l);
        }
        return new Explanation(code, l,
                text(entry, "title", code),
                text(entry, "explanation", ""),
                list(entry.get("steps")),
                list(entry.get("references")),
                false);
    }

    private JsonNode find(String code, String lang) {
        JsonNode r = root();
        if (r == null) {
            return null;
        }
        if (r.isArray()) {
            for (JsonNode e : r) {
                if (code.equals(e.path("code").asText()) && lang.equals(e.path("lang").asText())) {
                    return e;
                }
            }
            return null;
        }
        JsonNode byLang = r.path(code).path(lang);
        return byLang.isObject() ? byLang : null;
    }

    private synchronized JsonNode root() {
        for (Path p : candidates) {
            try {
                if (!Files.isRegularFile(p)) {
                    continue;
                }
                long modified = Files.getLastModifiedTime(p).toMillis();
                if (p.equals(loadedFrom) && modified == loadedModified) {
                    return root;
                }
                JsonNode parsed;
                if (Files.size(p) == 0) {
                    parsed = null;
                } else {
                    // UTF-8 explicit: nu depindem de codificarea implicita a sistemului.
                    try (var reader = Files.newBufferedReader(p, StandardCharsets.UTF_8)) {
                        parsed = mapper.readTree(reader);
                    }
                }
                loadedFrom = p;
                loadedModified = modified;
                root = parsed;
                return root;
            } catch (IOException e) {
                log.warn("Nu pot citi {}: {}", p, e.getMessage());
                return null;
            }
        }
        return null;
    }

    private static Explanation fallback(String code, String lang) {
        String pretty = code.replace('_', ' ').toLowerCase(Locale.ROOT);
        if ("en".equals(lang)) {
            return new Explanation(code, lang, pretty,
                    "A detailed explanation for this finding is not available yet.",
                    List.of("Check whether this service needs to be reachable from your network; if not, turn it off."),
                    List.of(), true);
        }
        return new Explanation(code, lang, pretty,
                "Explicația detaliată pentru această problemă nu este gata încă.",
                List.of("Verifică dacă serviciul trebuie să fie accesibil din rețea; dacă nu, oprește-l."),
                List.of(), true);
    }

    private static String text(JsonNode n, String field, String def) {
        JsonNode v = n.get(field);
        return v != null && v.isTextual() ? v.asText() : def;
    }

    private static List<String> list(JsonNode n) {
        List<String> out = new ArrayList<>();
        if (n != null && n.isArray()) {
            n.forEach(x -> out.add(x.asText()));
        }
        return out;
    }
}
