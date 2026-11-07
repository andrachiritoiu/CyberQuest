package ro.cyberquest.app.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;

/**
 * Date mock din classpath:mock/*.json pentru endpoint-urile care nu sunt gata (compare, trace, notificari)
 * si pentru DevSeed. Cheile din JSON sunt deja snake_case si se trimit asa cum sunt.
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
}
