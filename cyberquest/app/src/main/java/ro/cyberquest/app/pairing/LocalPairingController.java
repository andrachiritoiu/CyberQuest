package ro.cyberquest.app.pairing;

import com.cyberquest.engine.NmapXmlParser;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipFile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.history.ImportService;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapXmlHostnameEnricher;
import ro.cyberquest.app.scan.NmapXmlMerger;

@RestController
@RequestMapping("/api/local-agent")
public class LocalPairingController {
    public record ClaimRequest(String code,String agentName,String ticket) {
        @Override public String toString(){return "PairingClaim[redacted]";}
    }
    public record ConfirmRequest(String claimId) { }
    public record ScanRequest(String target, Boolean confirm) { }
    public record ImportResult(Long scanId) { }

    private final LocalPairingService service;
    private final NmapXmlMerger merger;
    private final NmapXmlHostnameEnricher enricher;
    private final ImportService importer;
    private final Path artifact;

    public LocalPairingController(LocalPairingService service, NmapXmlMerger merger,
            NmapXmlHostnameEnricher enricher, ImportService importer,
            @Value("${cyberquest.pairing.download:agent/target/cyberquest-agent.zip}") String artifact) {
        this.service=service;
        this.merger=merger;
        this.enricher=enricher;
        this.importer=importer;
        Path configured=Path.of(artifact);
        if ("agent/target/cyberquest-agent.zip".equals(artifact) && !Files.exists(configured))
            configured=Path.of("../agent/target/cyberquest-agent.zip");
        this.artifact=configured.toAbsolutePath().normalize();
    }

    @PostMapping("/pairing") public LocalPairingService.Code generate(){return service.generate();}
    @PostMapping("/pairing/claim") public LocalPairingService.Claim claim(@RequestBody ClaimRequest r){return service.claim(r.code(),r.agentName(),r.ticket());}
    @PostMapping("/pairing/confirm") public LocalPairingService.State confirm(@RequestBody ConfirmRequest r){return service.confirm(r.claimId());}
    @PostMapping("/pairing/poll") public LocalPairingService.Delivery poll(@RequestHeader("X-Agent-Claim")String ticket,@RequestBody ConfirmRequest r){return service.poll(r.claimId(),ticket);}
    @PostMapping("/heartbeat") public LocalPairingService.State heartbeat(@RequestHeader("X-Agent-Credential")String token,
            @RequestBody(required=false) LocalPairingService.Heartbeat body){return service.heartbeat(token,body);}
    @GetMapping("/status") public LocalPairingService.State status(){return service.status();}
    /** Browser asks the paired agent to scan; delivered on the agent's next heartbeat. */
    @PostMapping("/scan") public LocalPairingService.ScanView scan(@RequestBody ScanRequest r){return service.requestScan(r.target(),r.confirm());}

    /**
     * Agent uploads the two Nmap XML reports. The backend merges them with the
     * existing tested merger and imports the result through the official engine,
     * so findings/scores/history/notifications are identical to any other scan.
     * Requires the paired agent credential; the loopback guard still applies.
     */
    @PostMapping(path="/scans/import", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ImportResult importAgentScan(@RequestHeader("X-Agent-Credential") String credential,
            @RequestPart("tcp") MultipartFile tcp, @RequestPart("udp") MultipartFile udp,
            @RequestPart(value="hostnames", required=false) MultipartFile hostnames) throws IOException {
        service.verifyAgent(credential);
        if (tcp == null || udp == null || tcp.isEmpty() || udp.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,"FILE_REQUIRED",
                    "Sunt necesare ambele fișiere XML (TCP și UDP).","Both TCP and UDP XML files are required.");
        }
        if (tcp.getSize() > NmapXmlParser.MAX_XML_BYTES || udp.getSize() > NmapXmlParser.MAX_XML_BYTES) {
            throw ImportService.fileTooLarge();
        }
        Path dir = Files.createTempDirectory("cyberquest-agent-merge");
        try {
            Path tcpXml = dir.resolve("tcp.xml");
            Path udpXml = dir.resolve("udp.xml");
            Path merged = dir.resolve("merged.xml");
            tcp.transferTo(tcpXml);
            udp.transferTo(udpXml);
            merger.merge(List.of(tcpXml, udpXml), merged);
            byte[] xml = Files.readAllBytes(merged);
            if (hostnames != null && !hostnames.isEmpty()) {
                Map<String, String> hints = enricher.parseHints(
                        new String(hostnames.getBytes(), StandardCharsets.UTF_8));
                xml = enricher.apply(xml, hints);
            }
            var scan = importer.importXml("agent-scan-" + Instant.now().toEpochMilli() + ".xml", xml);
            return new ImportResult(scan.scanId());
        } catch (NmapScanException e) {
            throw ImportService.parseError();
        } finally {
            deleteTree(dir);
        }
    }

    @PostMapping("/disconnect") @ResponseStatus(HttpStatus.NO_CONTENT) public void disconnect(){service.disconnect();}
    @GetMapping("/download") public ResponseEntity<FileSystemResource> download() throws Exception {
        if(!Files.isRegularFile(artifact))throw unavailable();
        try(var zip=new ZipFile(artifact.toFile())){
            for(String name:new String[]{"cyberquest-agent.jar","start-agent.cmd","start-agent.sh","README.md"})
                if(zip.getEntry(name)==null)throw unavailable();
        }
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("application/zip"))
                .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=\"cyberquest-agent.zip\"")
                .header(HttpHeaders.CACHE_CONTROL,"no-store").body(new FileSystemResource(artifact));
    }

    private static void deleteTree(Path dir) {
        try (var paths = Files.walk(dir)) {
            paths.sorted(Comparator.reverseOrder()).forEach(p -> {
                try { Files.deleteIfExists(p); } catch (IOException ignored) { }
            });
        } catch (IOException ignored) { }
    }

    private ApiException unavailable(){return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"AGENT_DOWNLOAD_UNAVAILABLE","Construiește mai întâi distribuția agentului.","Build the agent distribution first.");}
}
