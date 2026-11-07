package ro.cyberquest.app.model;

import java.util.List;

/**
 * Rezultatul unei analize, inainte sa fie salvat (fara id, status, data).
 * Se salveaza in scans.result_json.
 * TODO(C3): conversia ScanResult (engine, B) -> ScanData.
 */
public record ScanData(String file, String network, Integer networkScore, MostDangerous mostDangerous,
                       String firstFixCode, List<DeviceView> devices, List<FindingView> findings) {

    public ScanData {
        devices = devices == null ? List.of() : List.copyOf(devices);
        findings = findings == null ? List.of() : List.copyOf(findings);
    }
}
