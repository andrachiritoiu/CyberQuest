package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** Project-defined, explainable guesses; not official rules or verified identities. */
public final class DeviceClassifier {
    /**
     * Preserves an existing nonblank type. Otherwise combines open-service and
     * whole-token hostname evidence. Conflicts or no evidence produce unknown.
     * Vendor alone never determines a type. Findings and ports are unchanged.
     */
    public Device classify(Device device) {
        if (device.deviceType() != null && !device.deviceType().isBlank()) {
            return device;
        }
        Set<String> candidates = new HashSet<>();
        for (var port : device.ports()) {
            if ("open".equals(port.state())) {
                if ("jetdirect".equals(port.service()) || "ipp".equals(port.service())) {
                    candidates.add("printer");
                } else if ("rtsp".equals(port.service())) {
                    candidates.add("camera");
                }
            }
        }
        if (device.hostname() != null) {
            for (String token : device.hostname().toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+")) {
                String type = switch (token) {
                    case "router", "gateway" -> "router";
                    case "printer" -> "printer";
                    case "camera", "ipcam" -> "camera";
                    case "phone", "iphone" -> "phone";
                    case "laptop", "desktop", "workstation", "pc" -> "computer";
                    default -> null;
                };
                if (type != null) {
                    candidates.add(type);
                }
            }
        }
        String type = candidates.size() == 1 ? candidates.iterator().next() : "unknown";
        return new Device(device.ip(), device.hostname(), device.vendor(), device.macMasked(),
                type, device.ports(), device.findings());
    }
}
