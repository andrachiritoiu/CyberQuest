package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.net.NetworkAdapter;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.ScopeGuard;

/**
 * POST /api/scans/live. Guardrail-ul este real deja de acum; scanarea este mock.
 * TODO(C8): LiveScanService (ExecutorService cu un fir) -> NmapRunner (A6) -> engine -> salvare.
 */
@RestController
public class LiveScanController {

    public record LiveScanRequest(String target, Boolean confirm) {
    }

    public record LiveScanAccepted(long scanId, String status, String target) {
    }

    private final NetworkAdapter network;

    public LiveScanController(NetworkAdapter network) {
        this.network = network;
    }

    @PostMapping("/api/scans/live")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public LiveScanAccepted start(@RequestBody LiveScanRequest req) {
        GuardDecision d = ScopeGuard.check(req.target(), network.detect().toGuardContext(),
                Boolean.TRUE.equals(req.confirm()));
        if (!d.allowed()) {
            throw GuardErrors.toException(d);
        }
        // Mock: scanarea 1 exista deja cu status "done", deci polling-ul lui D se termina imediat.
        return new LiveScanAccepted(1, "running", d.normalizedTarget());
    }
}
