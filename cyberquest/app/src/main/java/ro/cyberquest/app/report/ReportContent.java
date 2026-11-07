package ro.cyberquest.app.report;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Textele raportului scrise de E (content/report.json, E8): 6 sectiuni in ordine fixa, RO/EN,
 * si avertismentul obligatoriu. Citit in UTF-8 la fiecare cerere (E poate corecta textele fara restart).
 */
@Component
public class ReportContent {

    /** Ordinea si id-urile stabile din contractul E8. */
    public static final List<String> SECTION_IDS = List.of("executive_summary", "scan_scope_methodology",
            "detected_security_findings", "risk_analysis", "recommended_remediation_actions",
            "limitations_compliance_disclaimer");

    public record Section(String id, String title, String introduction, String template, String emptyState,
                          String noFindings, List<String> generalRecommendations) {
    }

    public record Localized(String lang, List<Section> sections, String disclaimer) {
    }

    private final ObjectMapper mapper;
    private final List<Path> candidates;

    public ReportContent(ObjectMapper mapper, @Value("${cyberquest.content-dir:content}") String contentDir) {
        this.mapper = mapper;
        Path dir = Path.of(contentDir);
        this.candidates = List.of(dir.resolve("report.json"), Path.of("..").resolve(dir).resolve("report.json"));
    }

    /** Textele intr-o singura limba. Lipsa fisierului sau a unei sectiuni = eroare (nu inventam texte). */
    public Localized load(String lang) {
        JsonNode root = read();
        JsonNode sections = root.path("sections");
        List<Section> out = new ArrayList<>();
        String disclaimer = null;
        for (String id : SECTION_IDS) {
            JsonNode s = null;
            for (JsonNode candidate : sections) {
                if (id.equals(candidate.path("id").asText())) {
                    s = candidate;
                }
            }
            JsonNode t = s == null ? null : s.path(lang);
            if (t == null || !t.isObject()) {
                throw new IllegalStateException("report.json: lipseste sectiunea " + id + " (" + lang + ")");
            }
            List<String> general = new ArrayList<>();
            t.path("general_recommendations").forEach(n -> general.add(n.asText()));
            out.add(new Section(id, text(t, "title"), text(t, "introduction"), text(t, "template"),
                    text(t, "empty_state"), text(t, "no_findings"), general));
            if ("limitations_compliance_disclaimer".equals(id)) {
                disclaimer = text(s.path("disclaimer"), lang);
            }
        }
        if (disclaimer == null || disclaimer.isBlank()) {
            throw new IllegalStateException("report.json: lipseste avertismentul obligatoriu (" + lang + ")");
        }
        return new Localized(lang, out, disclaimer);
    }

    private JsonNode read() {
        for (Path p : candidates) {
            if (Files.isRegularFile(p)) {
                try (var reader = Files.newBufferedReader(p, StandardCharsets.UTF_8)) {
                    return mapper.readTree(reader);
                } catch (IOException e) {
                    throw new UncheckedIOException("Nu pot citi " + p, e);
                }
            }
        }
        throw new IllegalStateException("content/report.json nu a fost gasit");
    }

    private static String text(JsonNode n, String field) {
        JsonNode v = n.get(field);
        return v == null || v.isNull() ? null : v.asText();
    }
}
