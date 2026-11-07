package ro.cyberquest.agent;

import java.io.IOException;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/local")
public class AgentController {
    private final NmapService nmap;
    private final ScanService scans;

    public AgentController(NmapService nmap, ScanService scans) {
        this.nmap = nmap;
        this.scans = scans;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "agent", "CyberQuest Local Agent", "version", "0.1.0");
    }

    @GetMapping("/nmap/status")
    public NmapService.Status status() {
        return nmap.status();
    }

    @PostMapping("/scan")
    public ResponseEntity<ScanResponse> scan(@RequestBody ScanRequest request) {
        var result = scans.scan(request);
        int status = switch (result.status()) {
            case "COMPLETED" -> 200;
            case "TIMED_OUT" -> 504;
            default -> 502;
        };
        return ResponseEntity.status(status).body(result);
    }

    @GetMapping(value = "/scans/{scanId}/xml", produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<byte[]> xml(@PathVariable java.util.UUID scanId) throws IOException {
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"scan-" +
                scanId + ".xml\"").body(scans.xml(scanId.toString()));
    }
}
