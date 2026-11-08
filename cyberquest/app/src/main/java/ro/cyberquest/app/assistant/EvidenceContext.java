package ro.cyberquest.app.assistant;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import ro.cyberquest.app.diff.ScanDiff;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanRecord;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Dovezile minime pentru o intrebare despre o scanare, copiate din baza de date (nu din intrebare).
 *
 * <ul>
 *   <li>Fara MAC-uri (nici mascate): nu sunt necesare pentru raspunsuri.</li>
 *   <li>Doar porturile in starea "open"; findings, severitati si scor exact cum le-a calculat motorul.</li>
 *   <li>Hostname, vendor, product, version, http_title sunt text NEINCREDERE: fara caractere de control si fara
 *       '&lt;', '&gt;', '`' (nu pot inchide blocul de date), trunchiate si escapate ca JSON.</li>
 * </ul>
 */
public final class EvidenceContext {

    static final int MAX_DEVICES = 64;
    static final int MAX_PORTS_PER_DEVICE = 32;
    static final int MAX_FINDINGS = 128;
    static final int MAX_CHANGES = 32;

    public record Port(int port, String protocol, String service, String product, String version, String httpTitle) {
    }

    public record Device(String ip, String vendor, String hostname, String type, List<Port> openPorts) {
    }

    public record Finding(String ip, Integer port, String protocol, String code, String severity, int points) {
    }

    /** Diferentele fata de scanarea anterioara (null daca nu exista una). */
    public record Previous(long scanId, Integer scoreBefore, String scoreTrend, List<Finding> resolved,
                           List<Finding> added, List<String> devicesNew, List<String> devicesGone,
                           List<String> portsOpened, List<String> portsClosed, List<Finding> unverified,
                           boolean complete) {
    }

    private final long scanId;
    private final Integer networkScore;
    private final String mostDangerousIp;
    private final String mostDangerousCode;
    private final String firstFixCode;
    private final List<Device> devices;
    private final List<Finding> findings;
    private final Previous previous;
    private final Set<String> ips;
    private final Set<Integer> ports;
    private final Set<String> codes;
    private final boolean complete;
    private final Set<String> incompleteIps;

    private EvidenceContext(long scanId, Integer networkScore, String mostDangerousIp, String mostDangerousCode,
                            String firstFixCode, List<Device> devices, List<Finding> findings, Previous previous,
                            boolean complete, Set<String> incompleteIps) {
        this.scanId = scanId;
        this.networkScore = networkScore;
        this.mostDangerousIp = mostDangerousIp;
        this.mostDangerousCode = mostDangerousCode;
        this.firstFixCode = firstFixCode;
        this.devices = List.copyOf(devices);
        this.findings = List.copyOf(findings);
        this.previous = previous;
        this.complete = complete;
        this.incompleteIps = Set.copyOf(incompleteIps);
        Set<String> ipSet = new LinkedHashSet<>();
        Set<Integer> portSet = new LinkedHashSet<>();
        Set<String> codeSet = new LinkedHashSet<>();
        for (Device d : this.devices) {
            ipSet.add(d.ip());
            d.openPorts().forEach(p -> portSet.add(p.port()));
        }
        for (Finding f : this.findings) {
            ipSet.add(f.ip());
            if (f.port() != null) {
                portSet.add(f.port());
            }
            codeSet.add(f.code());
        }
        if (previous != null) {
            for (Finding f : concat(concat(previous.resolved(), previous.added()), previous.unverified())) {
                ipSet.add(f.ip());
                if (f.port() != null) {
                    portSet.add(f.port());
                }
                codeSet.add(f.code());
            }
            ipSet.addAll(previous.devicesNew());
            ipSet.addAll(previous.devicesGone());
            for (String ref : concat(previous.portsOpened(), previous.portsClosed())) {
                // forma "ip port/proto service"
                String[] parts = ref.split(" ");
                ipSet.add(parts[0]);
                portSet.add(Integer.parseInt(parts[1].substring(0, parts[1].indexOf('/'))));
            }
        }
        this.ips = Collections.unmodifiableSet(ipSet);
        this.ports = Collections.unmodifiableSet(portSet);
        this.codes = Collections.unmodifiableSet(codeSet);
    }

    /** Construieste contextul dintr-o scanare finalizata si, optional, diferenta fata de cea anterioara. */
    public static EvidenceContext of(ScanRecord scan, ScanDiff diff) {
        List<Device> devices = new ArrayList<>();
        Set<String> incompleteIps = new LinkedHashSet<>();
        for (DeviceView d : scan.devices()) {
            if (devices.size() >= MAX_DEVICES || d.ip() == null) {
                if (d.ip() != null) incompleteIps.add(d.ip());
                continue;
            }
            List<Port> open = new ArrayList<>();
            for (PortView p : d.ports()) {
                if ("open".equals(p.state()) && open.size() >= MAX_PORTS_PER_DEVICE) incompleteIps.add(d.ip());
                if ("open".equals(p.state()) && open.size() < MAX_PORTS_PER_DEVICE) {
                    open.add(new Port(p.port(), untrusted(p.protocol(), 16), untrusted(p.service(), 32), untrusted(p.product(), 48),
                            untrusted(p.version(), 32), untrusted(p.title(), 64)));
                }
            }
            devices.add(new Device(d.ip(), untrusted(d.vendor(), 48), untrusted(d.hostname(), 64),
                    untrusted(d.type(), 24), open));
        }
        scan.findings().stream().skip(MAX_FINDINGS).map(FindingView::ip).forEach(incompleteIps::add);
        List<Finding> findings = scan.findings().stream().limit(MAX_FINDINGS)
                .map(f -> new Finding(f.ip(), f.port(), f.protocol(), f.code(), f.severity(), f.points())).toList();
        Previous previous = null;
        if (diff != null) {
            previous = new Previous(diff.beforeScanId(), diff.scoreBefore(), diff.scoreTrend(),
                    diff.findingsResolved().stream().limit(MAX_CHANGES).map(EvidenceContext::finding).toList(),
                    diff.findingsNew().stream().limit(MAX_CHANGES).map(EvidenceContext::finding).toList(),
                    diff.devicesNew().stream().limit(MAX_CHANGES).map(ScanDiff.DeviceRef::ip).toList(),
                    diff.devicesGone().stream().limit(MAX_CHANGES).map(ScanDiff.DeviceRef::ip).toList(),
                    diff.portsOpened().stream().limit(MAX_CHANGES).map(EvidenceContext::port).toList(),
                    diff.portsClosed().stream().limit(MAX_CHANGES).map(EvidenceContext::port).toList(),
                    diff.findingsUnverified().stream().limit(MAX_CHANGES).map(EvidenceContext::finding).toList(),
                    List.of(diff.findingsResolved(), diff.findingsNew(), diff.devicesNew(), diff.devicesGone(),
                            diff.portsOpened(), diff.portsClosed(), diff.findingsUnverified())
                            .stream().allMatch(list -> list.size() <= MAX_CHANGES));
        }
        String dangerIp = scan.mostDangerous() == null ? null : scan.mostDangerous().ip();
        String dangerCode = scan.mostDangerous() == null ? null : scan.mostDangerous().code();
        return new EvidenceContext(scan.scanId(), scan.networkScore(), dangerIp, dangerCode, scan.firstFixCode(),
                devices, findings, previous,
                scan.devices().size() <= MAX_DEVICES && scan.findings().size() <= MAX_FINDINGS && incompleteIps.isEmpty(),
                incompleteIps);
    }

    private static Finding finding(ScanDiff.FindingRef f) {
        return new Finding(f.ip(), f.port(), f.protocol(), f.code(), f.severity(), f.points());
    }

    private static String port(ScanDiff.PortRef p) {
        return p.ip() + " " + p.port() + "/" + p.protocol() + " " + (p.service() == null ? "unknown" : untrusted(p.service(), 32));
    }

    /**
     * Text din fisiere sau de la dispozitive: fara caractere de control/format, fara '&lt;', '&gt;', '`',
     * spatii comprimate, trunchiat. Rezultatul e o valoare de afisat, niciodata o instructiune.
     */
    static String untrusted(String value, int max) {
        if (value == null) {
            return null;
        }
        String clean = value.replaceAll("(?i)\\b[0-9a-f]{2}(?:[:-][0-9a-f]{2}){5}\\b", "[redacted]")
                .replaceAll("[\\p{Cntrl}\\p{Cf}]", " ").replaceAll("[<>`]", "")
                .replaceAll("\\s+", " ").strip();
        if (clean.isEmpty()) {
            return null;
        }
        return clean.length() <= max ? clean : clean.substring(0, max) + "…";
    }

    /** Blocul de date trimis catre LLM: JSON intre etichetele &lt;scan_evidence&gt;. */
    public String render(ObjectMapper mapper) {
        ObjectNode root = mapper.createObjectNode();
        root.put("scan_id", scanId);
        root.put("evidence_complete", complete);
        root.put("limitation", complete ? "Only recorded scan evidence; absence does not prove safety."
                : "Evidence was truncated. Missing devices, ports or findings are unknown, never absent or safe.");
        if (networkScore == null) {
            root.putNull("network_score");
        } else {
            root.put("network_score", networkScore);
        }
        root.put("score_formula", "max(0, 100 - sum of finding points)");
        ObjectNode danger = root.putObject("most_dangerous");
        danger.put("ip", mostDangerousIp);
        danger.put("finding_code", mostDangerousCode);
        root.put("first_fix_code", firstFixCode);
        ArrayNode devs = root.putArray("devices");
        for (Device d : devices) {
            ObjectNode n = devs.addObject();
            n.put("ip", d.ip());
            n.put("vendor", d.vendor());
            n.put("hostname", d.hostname());
            n.put("type_guess", d.type());
            ArrayNode ps = n.putArray("open_ports");
            for (Port p : d.openPorts()) {
                ObjectNode pn = ps.addObject();
                pn.put("port", p.port());
                pn.put("protocol", p.protocol());
                pn.put("service", p.service());
                pn.put("product", p.product());
                pn.put("version", p.version());
                pn.put("http_title", p.httpTitle());
            }
        }
        writeFindings(root.putArray("findings"), findings);
        if (previous == null) {
            root.putNull("previous_scan");
        } else {
            ObjectNode prev = root.putObject("previous_scan");
            prev.put("scan_id", previous.scanId());
            if (previous.scoreBefore() == null) {
                prev.putNull("network_score");
            } else {
                prev.put("network_score", previous.scoreBefore());
            }
            prev.put("score_trend", previous.scoreTrend());
            prev.put("evidence_complete", previous.complete());
            writeFindings(prev.putArray("findings_resolved"), previous.resolved());
            writeFindings(prev.putArray("findings_new"), previous.added());
            writeFindings(prev.putArray("findings_unverified"), previous.unverified());
            previous.devicesNew().forEach(prev.putArray("devices_new")::add);
            previous.devicesGone().forEach(prev.putArray("devices_gone")::add);
            previous.portsOpened().forEach(prev.putArray("ports_opened")::add);
            previous.portsClosed().forEach(prev.putArray("ports_closed")::add);
        }
        try {
            String data = mapper.writerWithDefaultPrettyPrinter().writeValueAsString(root)
                    .replaceAll("(?i)\\b[0-9a-f]{2}(?:[:-][0-9a-f]{2}){5}\\b", "[redacted]")
                    .replace("<", "\\u003c").replace(">", "\\u003e");
            return "<scan_evidence>\n" + data
                    + "\n</scan_evidence>";
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Evidence could not be serialized", e);
        }
    }

    private static void writeFindings(ArrayNode array, List<Finding> list) {
        for (Finding f : list) {
            ObjectNode n = array.addObject();
            n.put("ip", f.ip());
            if (f.port() == null) {
                n.putNull("port");
            } else {
                n.put("port", f.port());
            }
            n.put("protocol", f.protocol());
            n.put("finding_code", f.code());
            n.put("severity", f.severity() == null ? null : f.severity().toLowerCase(Locale.ROOT));
            n.put("points", f.points());
        }
    }

    private static <T> List<T> concat(List<T> a, List<T> b) {
        List<T> all = new ArrayList<>(a);
        all.addAll(b);
        return all;
    }

    public long scanId() { return scanId; }
    public Integer networkScore() { return networkScore; }
    public String mostDangerousIp() { return mostDangerousIp; }
    public String mostDangerousCode() { return mostDangerousCode; }
    public String firstFixCode() { return firstFixCode; }
    public List<Device> devices() { return devices; }
    public List<Finding> findings() { return findings; }
    public Previous previous() { return previous; }
    public boolean complete() { return complete; }
    public boolean completeForIp(String ip) { return !incompleteIps.contains(ip); }
    /** IP-urile, porturile si codurile care apar in dovezi (pentru verificarea raspunsului LLM). */
    public Set<String> ips() { return ips; }
    public Set<Integer> ports() { return ports; }
    public Set<String> codes() { return codes; }
}
