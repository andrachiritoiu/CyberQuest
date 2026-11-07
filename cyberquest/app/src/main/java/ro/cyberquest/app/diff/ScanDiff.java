package ro.cyberquest.app.diff;

import java.util.List;

/**
 * Raspunsul GET /api/scans/{id}/compare/{other} (before = id, after = other).
 *
 * <ul>
 *   <li>{@code scoreDelta} = after - before; {@code scoreTrend} = up | down | same (null daca lipseste un scor);</li>
 *   <li>dispozitivele se asociaza dupa IP; acelasi IP cu hostname/vendor/MAC diferit = {@code devicesPossibleChange};</li>
 *   <li>porturi deschise/inchise si findings rezolvate/noi doar pentru dispozitivele prezente in ambele scanari;</li>
 *   <li>findings-urile unui dispozitiv nou sunt in {@code findingsNew};</li>
 *   <li>findings-urile unui dispozitiv disparut NU sunt "rezolvate" (poate e doar oprit): {@code findingsUnverified}.</li>
 * </ul>
 */
public record ScanDiff(long beforeScanId, long afterScanId,
                       Integer scoreBefore, Integer scoreAfter, Integer scoreDelta, String scoreTrend,
                       List<DeviceRef> devicesNew, List<DeviceRef> devicesGone,
                       List<DeviceChange> devicesPossibleChange,
                       List<PortRef> portsOpened, List<PortRef> portsClosed,
                       List<FindingRef> findingsResolved, List<FindingRef> findingsNew,
                       List<FindingRef> findingsUnverified) {

    public record DeviceRef(String ip, String hostname, String vendor, String macMasked, String type) {
    }

    public record DeviceChange(String ip, DeviceRef before, DeviceRef after) {
    }

    public record PortRef(String ip, int port, String protocol, String service) {
    }

    public record FindingRef(String ip, Integer port, String protocol, String code, String severity, int points) {
    }
}
