package ro.cyberquest.app.diff;

import java.util.List;

/**
 * Raspunsul GET /api/scans/{id}/compare/{other} (before = id, after = other).
 *
 * <ul>
 *   <li>{@code scoreDelta} = after - before; {@code scoreTrend} = up | down | same (null daca lipseste un scor);</li>
 *   <li>dispozitivele se asociaza dupa IP; acelasi IP cu hostname/vendor/MAC diferit = {@code devicesPossibleChange};</li>
 *   <li>porturile comparate sunt doar pentru dispozitivele prezente in ambele scanari. {@code portsClosed} este
 *       uniunea tuturor porturilor care erau deschise inainte si nu mai sunt deschise; cele trei liste separate
 *       descriu dovezi diferite: {@code portsConfirmedClosed} (after=closed), {@code portsNoLongerOpen} (portul
 *       lipseste din scanarea de dupa) si {@code portsInconclusive} (filtered/open|filtered sau alta stare).</li>
 *   <li>findings-urile unui dispozitiv nou sunt in {@code findingsNew}; cele persistente in
 *       {@code findingsPersistent}; findings-urile unui dispozitiv disparut NU sunt "rezolvate": {@code findingsUnverified}.</li>
 * </ul>
 */
public record ScanDiff(long beforeScanId, long afterScanId,
                       Integer scoreBefore, Integer scoreAfter, Integer scoreDelta, String scoreTrend,
                       List<DeviceRef> devicesNew, List<DeviceRef> devicesGone,
                       List<DeviceChange> devicesPossibleChange,
                       List<PortRef> portsOpened, List<PortRef> portsClosed,
                       List<PortRef> portsConfirmedClosed, List<PortRef> portsNoLongerOpen,
                       List<PortRef> portsInconclusive,
                       List<FindingRef> findingsResolved, List<FindingRef> findingsPersistent,
                       List<FindingRef> findingsNew, List<FindingRef> findingsUnverified) {

    public record DeviceRef(String ip, String hostname, String vendor, String macMasked, String type) {
    }

    public record DeviceChange(String ip, DeviceRef before, DeviceRef after) {
    }

    /** {@code stateBefore}/{@code stateAfter} are null when the port is absent from that scan. */
    public record PortRef(String ip, int port, String protocol, String service,
                          String stateBefore, String stateAfter) {
    }

    public record FindingRef(String ip, Integer port, String protocol, String code, String severity, int points) {
    }
}
