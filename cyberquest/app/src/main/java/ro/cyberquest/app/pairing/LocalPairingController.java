package ro.cyberquest.app.pairing;

import java.nio.file.*;
import java.util.zip.ZipFile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import ro.cyberquest.app.api.ApiException;

@RestController
@RequestMapping("/api/local-agent")
public class LocalPairingController {
    public record ClaimRequest(String code,String agentName,String ticket) {
        @Override public String toString(){return "PairingClaim[redacted]";}
    }
    public record ConfirmRequest(String claimId) { }
    private final LocalPairingService service;
    private final Path artifact;
    public LocalPairingController(LocalPairingService service,
            @Value("${cyberquest.pairing.download:agent/target/cyberquest-agent.zip}") String artifact) {
        this.service=service;
        Path configured=Path.of(artifact);
        if ("agent/target/cyberquest-agent.zip".equals(artifact) && !Files.exists(configured))
            configured=Path.of("../agent/target/cyberquest-agent.zip");
        this.artifact=configured.toAbsolutePath().normalize();
    }
    @PostMapping("/pairing") public LocalPairingService.Code generate(){return service.generate();}
    @PostMapping("/pairing/claim") public LocalPairingService.Claim claim(@RequestBody ClaimRequest r){return service.claim(r.code(),r.agentName(),r.ticket());}
    @PostMapping("/pairing/confirm") public LocalPairingService.State confirm(@RequestBody ConfirmRequest r){return service.confirm(r.claimId());}
    @PostMapping("/pairing/poll") public LocalPairingService.Delivery poll(@RequestHeader("X-Agent-Claim")String ticket,@RequestBody ConfirmRequest r){return service.poll(r.claimId(),ticket);}
    @PostMapping("/heartbeat") public LocalPairingService.State heartbeat(@RequestHeader("X-Agent-Credential")String token){return service.heartbeat(token);}
    @GetMapping("/status") public LocalPairingService.State status(){return service.status();}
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
    private ApiException unavailable(){return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,"AGENT_DOWNLOAD_UNAVAILABLE","Construiește mai întâi distribuția agentului.","Build the agent distribution first.");}
}
