package ro.cyberquest.app.ask;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Port;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import java.security.Principal;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.content.ExplanationService;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanRecord;

@Service
public class AskService {
    public static final String FALLBACK_RO = "Nu pot determina din scanarea disponibilă. Nu există suficiente dovezi pentru a răspunde la această întrebare.";
    public static final String FALLBACK_EN = "I cannot determine this from the available scan. There is not enough evidence to answer this question.";
    private static final Pattern PORT_QUESTION = Pattern.compile(
            "(?:ce inseamna portul|ce este portul|este portul|is (?:tcp )?port|what does (?:tcp )?port|what is (?:tcp )?port) "
            + "([0-9]{1,5})(?: tcp)?(?: (?:deschis|inchis|open|closed|dangerous|periculos|safe|sigur|mean))?\\??");
    private static final Pattern CODE_QUESTION = Pattern.compile(
            "(?:what does ([a-z_]+) mean|ce inseamna ([a-z_]+)|([a-z_]+))\\??");
    private static final Set<String> KNOWN_STATES = Set.of(
            "open", "closed", "filtered", "open|filtered", "closed|filtered", "unfiltered");
    private final ScanEvidenceSource source;
    private final ExplanationService explanations;

    public AskService(ScanEvidenceSource source, ExplanationService explanations) {
        this.source = source;
        this.explanations = explanations;
    }

    public AskResponse ask(Principal user, AskRequest request) {
        if (request == null || request.scanId() == null || request.scanId() <= 0
                || request.question() == null || request.question().isBlank()
                || request.question().length() > 500
                || !Set.of("ro", "en").contains(request.language() == null ? "" : request.language())
                || (request.deviceId() != null && (request.deviceId().isBlank() || request.deviceId().length() > 64))) {
            throw ApiException.badRequest("INVALID_ASK_REQUEST",
                    "Trimite un ID de scanare, o întrebare de cel mult 500 de caractere și limba ro sau en.",
                    "Provide a scan ID, a question of at most 500 characters, and language ro or en.");
        }
        ScanRecord scan = source.loadAuthorized(user, request.scanId());
        boolean ro = request.language().equals("ro");
        if (!ScanRecord.DONE.equals(scan.status())) {
            return fallback(scan.scanId(), ro, List.of());
        }
        var devices = scan.devices().stream()
                .filter(d -> request.deviceId() == null || request.deviceId().equals(d.ip())).toList();
        // IP is the model's only public device identity. Do not conflate duplicate IP entries.
        var seen = new HashSet<String>();
        if (devices.isEmpty() || devices.stream().anyMatch(d -> d.ip() == null || !seen.add(d.ip()))) {
            return fallback(scan.scanId(), ro, List.of());
        }
        for (var device : devices) {
            var endpoints = new HashSet<String>();
            if (device.ports().stream().anyMatch(p -> !endpoints.add(p.protocol() + ":" + p.port()))) {
                return fallback(scan.scanId(), ro, List.of());
            }
        }
        String q = Normalizer.normalize(request.question(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).strip().replaceAll("\\s+", " ");
        boolean printer = Set.of("is my printer exposed?", "is my printer exposed",
                "este imprimanta mea expusa?", "este imprimanta mea expusa",
                "imprimanta mea este expusa?", "imprimanta mea este expusa").contains(q);
        var portQuestion = PORT_QUESTION.matcher(q);
        if (printer || portQuestion.matches()) {
            int port = printer ? 9100 : Integer.parseInt(portQuestion.group(1));
            if (port < 1 || port > 65535) {
                return fallback(scan.scanId(), ro, List.of());
            }
            boolean riskQuestion = q.matches(".* (dangerous|periculos|safe|sigur)\\??");
            return portAnswer(scan, devices, port, printer, riskQuestion, request.language());
        }
        var codeQuestion = CODE_QUESTION.matcher(q);
        if (codeQuestion.matches()) {
            String code = java.util.stream.IntStream.rangeClosed(1, 3)
                    .mapToObj(codeQuestion::group).filter(Objects::nonNull).findFirst().orElse("")
                    .toUpperCase(Locale.ROOT);
            try {
                OfficialDetectionRules.valueOf(code);
                return findingAnswer(scan, devices, code, request.language());
            } catch (IllegalArgumentException ignored) {
                // Unknown codes and unrestricted instructions are never treated as facts.
            }
        }
        return fallback(scan.scanId(), ro, List.of());
    }

    private AskResponse portAnswer(ScanRecord scan, List<DeviceView> devices, int number,
                                   boolean printer, boolean riskQuestion, String lang) {
        boolean ro = lang.equals("ro");
        List<AskResponse.Evidence> evidence = new ArrayList<>();
        List<String> lines = new ArrayList<>();
        Set<String> educationalCodes = new HashSet<>();
        boolean unknown = false;
        boolean printerFinding = false;
        for (var device : devices) {
            var matches = device.ports().stream()
                    .filter(p -> p.port() == number && "tcp".equals(p.protocol())).toList();
            // Multiple rows for the same endpoint are ambiguous rather than merged.
            if (matches.size() > 1) {
                return fallback(scan.scanId(), ro, List.of());
            }
            for (var port : matches) {
                var findings = supportedFindings(scan, device).stream()
                        .filter(f -> Objects.equals(f.port(), number) && "tcp".equals(f.protocol())).toList();
                if (findings.isEmpty()) {
                    evidence.add(reference(device, port, null));
                } else {
                    for (var finding : findings) {
                        evidence.add(reference(device, port, finding));
                        educationalCodes.add(finding.code());
                        printerFinding |= finding.code().equals("PRINTER_RAW_EXPOSED");
                    }
                }
                if (!KNOWN_STATES.contains(port.state() == null ? "" : port.state())) {
                    unknown = true;
                } else {
                    String state = port.state();
                    if (ro) {
                        state = switch (state) {
                            case "open" -> "deschis (open)";
                            case "closed" -> "închis (closed)";
                            default -> state;
                        };
                    }
                    lines.add((ro ? "Dispozitiv " : "Device ") + device.ip() + ": TCP " + number
                            + (ro ? " are starea raportată " : " has reported state ") + state + ".");
                }
            }
        }
        if (evidence.isEmpty() || evidence.size() > 100 || unknown || (printer && !printerFinding)
                || (riskQuestion && educationalCodes.isEmpty())) {
            return fallback(scan.scanId(), ro, evidence.size() > 100 ? List.of() : evidence);
        }
        educationalCodes.stream().sorted().forEach(code -> {
            lines.add((ro ? "Constatare înregistrată: " : "Recorded finding: ") + code + ".");
            addEducation(lines, code, lang);
        });
        if (riskQuestion) {
            lines.add(ro ? "Aceste indicii nu stabilesc dacă folosirea serviciului este sigură."
                    : "These observations do not establish whether using the service is safe.");
        }
        lines.add(ro
                ? "Observațiile descriu doar această scanare; lipsa unei intrări nu înseamnă port închis, iar un port deschis nu dovedește tipul dispozitivului sau exploatarea lui."
                : "These observations describe only this scan; a missing entry does not mean a closed port, and an open port does not prove device type or exploitation.");
        return new AskResponse(String.join(" ", lines), true, evidence, scan.scanId());
    }

    private AskResponse findingAnswer(ScanRecord scan, List<DeviceView> devices, String code, String lang) {
        var refs = new ArrayList<AskResponse.Evidence>();
        for (var device : devices) {
            for (var finding : supportedFindings(scan, device)) {
                if (!code.equals(finding.code())) {
                    continue;
                }
                PortView port = device.ports().stream()
                        .filter(p -> Objects.equals(finding.port(), p.port())
                                && Objects.equals(finding.protocol(), p.protocol())).findFirst().orElse(null);
                refs.add(reference(device, port, finding));
            }
        }
        if (refs.isEmpty() || refs.size() > 100) {
            return fallback(scan.scanId(), lang.equals("ro"), List.of());
        }
        var lines = new ArrayList<String>();
        lines.add((lang.equals("ro") ? "Constatare înregistrată în scanarea selectată: "
                : "Finding recorded in the selected scan: ") + code + ".");
        addEducation(lines, code, lang);
        lines.add(lang.equals("ro") ? "Aceasta nu dovedește exploatare sau compromitere."
                : "This does not prove exploitation or compromise.");
        return new AskResponse(String.join(" ", lines), true, refs, scan.scanId());
    }

    private void addEducation(List<String> lines, String code, String lang) {
        var content = explanations.get(code, lang);
        if (!content.fallback() && !content.explanation().isBlank()) {
            lines.add((lang.equals("ro") ? "Context educațional pentru această constatare: "
                    : "Educational context for this finding: ") + content.explanation());
        }
    }

    // A finding must BOTH be stored in this scan and still be supported by its port metadata.
    // Reuse the engine instead of implementing a second set of detection predicates.
    private List<FindingView> supportedFindings(ScanRecord scan, DeviceView device) {
        var ports = device.ports().stream().map(p -> new Port(p.port(), p.protocol(), p.state(),
                p.service(), null, p.title(), p.tunnel(), p.product(), p.version())).toList();
        var verified = OfficialDetectionRules.engine().analyze(new Device(device.ip(), device.hostname(),
                device.vendor(), device.macMasked(), device.type(), ports, List.of())).findings();
        return scan.findings().stream().filter(f -> Objects.equals(f.ip(), device.ip()))
                .filter(f -> verified.stream().anyMatch(v -> v.code().equals(f.code())
                        && Objects.equals(v.port(), f.port()) && Objects.equals(v.protocol(), f.protocol())))
                .toList();
    }

    private AskResponse.Evidence reference(DeviceView device, PortView port, FindingView finding) {
        return new AskResponse.Evidence(device.ip(), port == null ? null : port.port(),
                port == null ? null : port.protocol(), port == null ? null : port.state(),
                port == null ? null : port.service(), port == null ? null : port.product(),
                port == null ? null : port.version(), finding == null ? null : finding.code(),
                finding == null ? null : finding.evidenceId());
    }

    private AskResponse fallback(long scanId, boolean ro, List<AskResponse.Evidence> evidence) {
        return new AskResponse(ro ? FALLBACK_RO : FALLBACK_EN, false, evidence, scanId);
    }
}
