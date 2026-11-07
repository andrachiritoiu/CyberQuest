package ro.cyberquest.app.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.live.LiveScanService;
import ro.cyberquest.app.live.LiveScanService.LiveScanAccepted;

/** POST /api/scans/live {target, confirm} -> 202 {scan_id, status: "running", target}. */
@RestController
public class LiveScanController {

    public record LiveScanRequest(String target, Boolean confirm) {
    }

    private final LiveScanService live;

    public LiveScanController(LiveScanService live) {
        this.live = live;
    }

    @PostMapping("/api/scans/live")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public LiveScanAccepted start(@RequestBody LiveScanRequest req) {
        return live.start(req.target(), Boolean.TRUE.equals(req.confirm()));
    }
}
