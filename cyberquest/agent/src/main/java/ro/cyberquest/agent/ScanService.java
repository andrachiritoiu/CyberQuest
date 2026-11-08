package ro.cyberquest.agent;

import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ScanService {
    private final NmapService nmap;
    private final Path directory;
    private final Semaphore permit = new Semaphore(1);
    private final Map<String, Path> completed = new ConcurrentHashMap<>();
    private int attempted;

    public ScanService(NmapService nmap, @Value("${agent.scans-directory:data/agent-scans}") String directory) throws IOException {
        this.nmap = nmap;
        this.directory = Path.of(directory).toAbsolutePath().normalize();
        Files.createDirectories(this.directory);
        SensitiveFiles.directory(this.directory);
        if (Files.isSymbolicLink(this.directory)) {
            throw new IOException("Scan directory must not be a symbolic link.");
        }
    }

    public ScanResponse scan(ScanRequest request) {
        if (request == null || !"127.0.0.1".equals(request.target())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only the literal target 127.0.0.1 is supported.");
        }
        if (!Boolean.TRUE.equals(request.confirm())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Set confirm=true to authorize scanning this computer.");
        }
        if (!permit.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "A scan is already running.");
        }
        String id = UUID.randomUUID().toString();
        Path xml = directory.resolve("scan-" + id + ".xml");
        try {
            if (attempted >= 100) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Session scan limit reached; review stored scans and restart the agent.");
            }
            attempted++;
            var available = nmap.status();
            if (!available.installed()) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, available.message());
            }
            var result = nmap.scan(xml);
            SensitiveFiles.file(xml);
            if (result.timedOut()) {
                return failure(id, "TIMED_OUT", result, "Scan exceeded the configured duration.");
            }
            if (!Integer.valueOf(0).equals(result.exitCode())) {
                return failure(id, "FAILED", result, "Nmap exited unsuccessfully.");
            }
            try {
                if (!Files.isRegularFile(xml, LinkOption.NOFOLLOW_LINKS)) {
                    throw new IOException("Nmap did not create a regular XML file.");
                }
                var devices = new NmapXmlParser().parse(xml).stream()
                        .map(OfficialDetectionRules.engine()::analyze).toList();
                completed.put(id, xml);
                return new ScanResponse(id, "COMPLETED", request.target(), xml.getFileName().toString(),
                        result.exitCode(), result.diagnostics(), null, devices);
            } catch (NmapParseException | IOException e) {
                return failure(id, "FAILED", result, "Generated XML is missing, oversized, or incompatible with the secure engine parser.");
            }
        } catch (IOException e) {
            return failure(id, "FAILED", new ProcessRunner.Result(null, false, ""),
                    "Could not execute Nmap; check the configured executable and scan directory.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return failure(id, "FAILED", new ProcessRunner.Result(null, false, ""), "Scan interrupted.");
        } finally {
            // Partial/invalid output is never downloadable and does not accumulate.
            if (!completed.containsKey(id)) {
                try {
                    Files.deleteIfExists(xml);
                } catch (IOException ignored) {
                    // A filesystem denial must not leak a concurrency permit.
                }
            }
            permit.release();
        }
    }

    private ScanResponse failure(String id, String status, ProcessRunner.Result result, String message) {
        return new ScanResponse(id, status, "127.0.0.1", null, result.exitCode(),
                result.diagnostics(), message, List.of());
    }

    public byte[] xml(String id) throws IOException {
        Path file = completed.get(id);
        if (file == null || !Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        try (var input = Files.newInputStream(file)) {
            byte[] bytes = input.readNBytes(NmapXmlParser.MAX_XML_BYTES + 1);
            if (bytes.length > NmapXmlParser.MAX_XML_BYTES) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Stored XML exceeds the size limit.");
            }
            return bytes;
        }
    }
}
