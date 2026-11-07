package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;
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
    private final ScanRepository scans;

    public LiveScanController(NetworkAdapter network, ScanRepository scans) {
        this.network = network;
        this.scans = scans;
    }

    @PostMapping("/api/scans/live")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public LiveScanAccepted start(@RequestBody LiveScanRequest req) {
        GuardDecision d = ScopeGuard.check(req.target(), network.detect().toGuardContext(),
                Boolean.TRUE.equals(req.confirm()));
        if (!d.allowed()) {
            throw GuardErrors.toException(d);
        }
        // Pana la C8: cream randul real si il marcam imediat "failed", ca polling-ul lui D sa se termine.
        long id = scans.create(ScanRecord.SOURCE_LIVE, null, d.normalizedTarget());
        scans.fail(id, "LIVE_SCAN_NOT_READY");
        return new LiveScanAccepted(id, ScanRecord.RUNNING, d.normalizedTarget());
    }
}
