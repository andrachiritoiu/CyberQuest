package ro.cyberquest.app.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;

/**
 * Date mock din classpath:mock/*.json, ca D sa lucreze inainte de motor (B) si de SQLite (C2).
 * Cheile din JSON sunt deja snake_case si se trimit asa cum sunt.
 * TODO(C2/C3): dispare cand endpoint-urile citesc din baza de date.
 */
@Component
public class MockData {

    private final ObjectMapper mapper;

    public MockData(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    /** O copie noua la fiecare apel, ca nimeni sa nu modifice mock-ul partajat. */
    public JsonNode load(String name) {
        try (InputStream in = new ClassPathResource("mock/" + name + ".json").getInputStream()) {
            return mapper.readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException("Mock lipsa: " + name, e);
        }
    }

    public ObjectNode scan(long id) {
        if (id != 1 && id != 2) {
            throw ApiException.notFound("scanarea " + id);
        }
        return (ObjectNode) load("scan-" + id);
    }
}
