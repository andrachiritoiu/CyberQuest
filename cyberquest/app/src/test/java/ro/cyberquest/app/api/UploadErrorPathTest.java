package ro.cyberquest.app.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

/**
 * Mesajele de upload depind de cale (ErrorAdvice): /api/eml/** are limita de 1 MB si texte pentru .eml,
 * importul nmap ramane FILE_TOO_LARGE / 10 MB.
 *
 * <p>Server Tomcat real pe 127.0.0.1 (MockMvc nu aplica limitele multipart). max-swallow-size=-1 doar aici:
 * Tomcat citeste restul cererii de 11 MB, deci clientul primeste raspunsul in loc de "connection reset".
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "server.tomcat.max-swallow-size=-1")
class UploadErrorPathTest {

    private static final int ELEVEN_MB = 11 * 1024 * 1024;
    private static final String BOUNDARY = "cqTestBoundary7d1";

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper mapper;

    private final HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

    private HttpResponse<String> post(String path, byte[] body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .header("Content-Type", "multipart/form-data; boundary=" + BOUNDARY)
                .header("X-CyberQuest-Confirm", "1")
                .timeout(Duration.ofSeconds(60))
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
        return client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    }

    /** Un singur fisier cu {@code size} octeti; {@code close=false} lasa multipart-ul neterminat (stricat). */
    private static byte[] multipart(String field, String filename, int size, boolean close) {
        ByteArrayOutputStream out = new ByteArrayOutputStream(size + 512);
        out.writeBytes(("--" + BOUNDARY + "\r\nContent-Disposition: form-data; name=\"" + field + "\"; filename=\""
                + filename + "\"\r\nContent-Type: application/octet-stream\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        byte[] content = new byte[size];
        Arrays.fill(content, (byte) 'a');
        out.writeBytes(content);
        if (close) {
            out.writeBytes(("\r\n--" + BOUNDARY + "--\r\n").getBytes(StandardCharsets.US_ASCII));
        }
        return out.toByteArray();
    }

    private JsonNode error(HttpResponse<String> response, int status, String code) throws Exception {
        assertEquals(status, response.statusCode(), response.body());
        JsonNode json = mapper.readTree(response.body());
        assertEquals(code, json.path("error_code").asText(), response.body());
        assertEquals(3, json.size(), response.body());
        assertFalse(response.body().contains("Exception"), response.body());
        return json;
    }

    @Test
    void elevenMegabytesOnEmlGivesEmlTooLargeWithOneMegabyteMessage() throws Exception {
        JsonNode json = error(post("/api/eml/analyze", multipart("file", "mare.eml", ELEVEN_MB, true)),
                413, "EML_TOO_LARGE");
        assertEquals("Fișierul este prea mare. Limita pentru un e-mail este 1 MB.", json.path("message_ro").asText());
        assertEquals("The file is too large. The limit for an e-mail is 1 MB.", json.path("message_en").asText());
    }

    @Test
    void elevenMegabytesOnImportKeepsFileTooLargeWithTenMegabyteMessage() throws Exception {
        JsonNode json = error(post("/api/scans/import", multipart("file", "mare.xml", ELEVEN_MB, true)),
                413, "FILE_TOO_LARGE");
        assertEquals("Fișierul este prea mare. Limita este 10 MB.", json.path("message_ro").asText());
        assertEquals("The file is too large. The limit is 10 MB.", json.path("message_en").asText());
    }

    @Test
    void missingOrBrokenFileMessageDependsOnPath() throws Exception {
        // multipart stricat (fara delimitatorul de final): MultipartException in ErrorAdvice
        JsonNode eml = error(post("/api/eml/analyze", multipart("file", "m.eml", 10, false)), 400, "FILE_REQUIRED");
        assertEquals("Alege un fișier .eml (un e-mail salvat).", eml.path("message_ro").asText());
        assertEquals("Choose an .eml file (a saved e-mail).", eml.path("message_en").asText());

        JsonNode xml = error(post("/api/scans/import", multipart("file", "s.xml", 10, false)), 400, "FILE_REQUIRED");
        assertEquals("Alege un fișier XML de la nmap.", xml.path("message_ro").asText());
        assertEquals("Choose an nmap XML file.", xml.path("message_en").asText());

        // campul "file" lipseste: import -> MissingServletRequestPartException; eml -> controller (required=false)
        JsonNode missingXml = error(post("/api/scans/import", multipart("altceva", "s.xml", 10, true)),
                400, "FILE_REQUIRED");
        assertEquals("Choose an nmap XML file.", missingXml.path("message_en").asText());
        JsonNode missingEml = error(post("/api/eml/analyze", multipart("altceva", "m.eml", 10, true)),
                400, "FILE_REQUIRED");
        assertEquals("Choose an .eml file (a saved e-mail).", missingEml.path("message_en").asText());
    }
}
