package ro.cyberquest.agent;

import com.cyberquest.engine.Device;
import java.util.List;

public record ScanResponse(String scanId, String status, String target, String xmlFile,
                           Integer exitCode, String diagnostics, String message, List<Device> devices) {
    public ScanResponse {
        devices = List.copyOf(devices);
    }
}
