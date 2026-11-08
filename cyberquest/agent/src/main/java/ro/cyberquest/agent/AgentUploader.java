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
import java.util.Map;
import java.util.UUID;

/** Sends the two Nmap XML reports (and optional hostname hints) to the paired backend. */
public interface AgentUploader {
    long upload(URI backend, String credential, Path tcpXml, Path udpXml,
                Map<String, String> hostnames) throws Exception;

    final class Http implements AgentUploader {
        private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        private final ObjectMapper mapper = new ObjectMapper();

        @Override
        public long upload(URI backend, String credential, Path tcpXml, Path udpXml,
                           Map<String, String> hostnames) throws Exception {
            String boundary = "----CyberQuest" + UUID.randomUUID().toString().replace("-", "");
            byte[] body = multipart(boundary, tcpXml, udpXml, hostnames);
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

        private byte[] multipart(String boundary, Path tcp, Path udp,
                                 Map<String, String> hostnames) throws Exception {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            part(out, boundary, "tcp", "tcp.xml", "application/xml", Files.readAllBytes(tcp));
            part(out, boundary, "udp", "udp.xml", "application/xml", Files.readAllBytes(udp));
            if (hostnames != null && !hostnames.isEmpty()) {
                part(out, boundary, "hostnames", "hostnames.json", "application/json",
                        mapper.writeValueAsBytes(hostnames));
            }
            out.write(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            return out.toByteArray();
        }

        private static void part(ByteArrayOutputStream out, String boundary, String name,
                                 String filename, String contentType, byte[] data) {
            out.writeBytes(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            out.writeBytes(("Content-Disposition: form-data; name=\"" + name + "\"; filename=\"" + filename + "\"\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            out.writeBytes(("Content-Type: " + contentType + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            out.writeBytes(data);
            out.writeBytes("\r\n".getBytes(StandardCharsets.UTF_8));
        }
    }
}
