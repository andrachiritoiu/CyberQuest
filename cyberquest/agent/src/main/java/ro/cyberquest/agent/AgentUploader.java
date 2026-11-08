package ro.cyberquest.agent;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;

/** Sends the two Nmap XML reports to the paired backend for merging and analysis. */
public interface AgentUploader {
    long upload(URI backend, String credential, Path tcpXml, Path udpXml) throws Exception;

    final class Http implements AgentUploader {
        private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        private final ObjectMapper mapper = new ObjectMapper();

        @Override
        public long upload(URI backend, String credential, Path tcpXml, Path udpXml) throws Exception {
            String boundary = "----CyberQuest" + UUID.randomUUID().toString().replace("-", "");
            byte[] body = multipart(boundary, tcpXml, udpXml);
            HttpRequest request = HttpRequest.newBuilder(backend.resolve("/api/local-agent/scans/import"))
                    .timeout(Duration.ofSeconds(60))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .header("X-Agent-Credential", credential)
                    .header("X-CyberQuest-Confirm", "1")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new IllegalStateException("Backend import failed (HTTP " + response.statusCode() + ").");
            }
            JsonNode node = mapper.readTree(response.body());
            long scanId = node.path("scan_id").asLong(0);
            if (scanId <= 0) throw new IllegalStateException("Backend import did not return a scan_id.");
            return scanId;
        }

        private static byte[] multipart(String boundary, Path tcp, Path udp) throws Exception {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            part(out, boundary, "tcp", "tcp.xml", tcp);
            part(out, boundary, "udp", "udp.xml", udp);
            out.write(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            return out.toByteArray();
        }

        private static void part(ByteArrayOutputStream out, String boundary, String name,
                                 String filename, Path path) throws Exception {
            out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Disposition: form-data; name=\"" + name + "\"; filename=\"" + filename + "\"\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            out.write("Content-Type: application/xml\r\n\r\n".getBytes(StandardCharsets.UTF_8));
            out.write(Files.readAllBytes(path));
            out.write("\r\n".getBytes(StandardCharsets.UTF_8));
        }
    }
}
