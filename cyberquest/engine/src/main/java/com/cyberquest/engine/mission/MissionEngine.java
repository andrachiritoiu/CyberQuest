package com.cyberquest.engine.mission;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.ScanResult;
import com.cyberquest.engine.analysis.RiskPrioritizer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

/** Pure mission generation from already analyzed findings; never runs detection. */
public final class MissionEngine {
    public enum Reason { MISSING_TEMPLATE, MISSING_TRANSLATION, MISSING_SCAN_ID }
    public record Diagnostic(Reason reason, String findingCode, String deviceIp, Integer port, String protocol) { }
    public record Generation(List<Mission> missions, List<Diagnostic> diagnostics) {
        public Generation {
            missions = List.copyOf(missions);
            diagnostics = List.copyOf(diagnostics);
        }
    }
    private record Source(Device device, Finding finding) { }
    private record Key(String ip, String code, Integer port, String protocol) { }

    private static final Comparator<String> TEXT = Comparator.nullsLast(Comparator.naturalOrder());
    private static final Comparator<Source> ORDER = Comparator
            .comparingInt((Source source) -> severity(source.finding().severity())).reversed()
            .thenComparing(Comparator.comparingInt((Source source) -> source.finding().points()).reversed())
            .thenComparing(source -> source.device().ip(), RiskPrioritizer::compareIps)
            .thenComparing(source -> source.finding().code(), TEXT)
            .thenComparing(source -> source.finding().port(), Comparator.nullsFirst(Comparator.naturalOrder()))
            .thenComparing(source -> source.finding().protocol(), TEXT);

    private final MissionCatalog catalog;
    private final Map<String, String> rooms;

    public MissionEngine(MissionCatalog catalog) {
        this(catalog, Map.of("router", "Router Castle", "computer", "Laptop Lab",
                "printer", "Smart Home Island", "camera", "Smart Home Island",
                "phone", "Smart Home Island", "unknown", "Smart Home Island"));
    }

    /** Configurable project room policy; unknown is the explicit fallback. */
    public MissionEngine(MissionCatalog catalog, Map<String, String> rooms) {
        this.catalog = Objects.requireNonNull(catalog);
        this.rooms = Map.copyOf(rooms);
        MissionCatalog.text(this.rooms.get("unknown"));
        this.rooms.values().forEach(MissionCatalog::text);
    }

    /**
     * Missing content yields diagnostics, never fabricated lessons or translations.
     * The caller must supply a trusted analyzed scan with a stable scanId. Exact
     * duplicate hosts/findings collapse; ambiguous duplicate IPs or conflicting
     * finding payloads fail explicitly pending Person C's identity contract.
     */
    public Generation generate(ScanResult scan, String language) {
        if (!"ro".equals(language) && !"en".equals(language)) {
            throw new IllegalArgumentException("Choose ro or en explicitly.");
        }
        if (scan.scanId() == null || scan.scanId().isBlank()) {
            return new Generation(List.of(), List.of(new Diagnostic(Reason.MISSING_SCAN_ID, null, null, null, null)));
        }
        Map<String, Device> devices = new HashMap<>();
        Map<Key, Source> unique = new HashMap<>();
        for (Device device : scan.devices()) {
            Device previous = devices.putIfAbsent(device.ip(), device);
            if (previous != null && !previous.equals(device)) {
                throw new IllegalArgumentException("Ambiguous duplicate device IP; supply a trusted identity mapping.");
            }
            for (Finding finding : device.findings()) {
                Key key = new Key(device.ip(), finding.code(), finding.port(), finding.protocol());
                Source source = new Source(device, finding);
                Source existing = unique.putIfAbsent(key, source);
                if (existing != null && !existing.finding().equals(finding)) {
                    throw new IllegalArgumentException("Conflicting evidence for the same mission finding identity.");
                }
            }
        }
        var risk = new RiskPrioritizer();
        var most = risk.select(scan.devices());
        Source first = null;
        if (most.isPresent()) {
            Device device = devices.get(most.orElseThrow().ip());
            first = new Source(device, risk.firstFix(device).orElseThrow());
        }
        Source priority = first;
        var sources = unique.values().stream().sorted(Comparator
                .comparing((Source source) -> !source.equals(priority)).thenComparing(ORDER)).toList();
        List<Mission> missions = new ArrayList<>();
        List<Diagnostic> diagnostics = new ArrayList<>();
        for (Source source : sources) {
            Finding finding = source.finding();
            var template = catalog.find(finding.code());
            if (template.isEmpty()) {
                diagnostics.add(diagnostic(Reason.MISSING_TEMPLATE, source));
                continue;
            }
            MissionTemplate content = template.orElseThrow();
            var translation = content.translations().get(language);
            if (translation == null) {
                diagnostics.add(diagnostic(Reason.MISSING_TRANSLATION, source));
                continue;
            }
            String type = source.device().deviceType();
            String room = type == null ? rooms.get("unknown") : rooms.getOrDefault(type, rooms.get("unknown"));
            missions.add(new Mission(id(scan, source, content), scan.scanId(), scan.file(), source.device().ip(),
                    finding, content.version(), room, content.difficulty(), content.xp(), language, translation.lesson()));
        }
        return new Generation(missions, diagnostics);
    }

    private static Diagnostic diagnostic(Reason reason, Source source) {
        return new Diagnostic(reason, source.finding().code(), source.device().ip(),
                source.finding().port(), source.finding().protocol());
    }

    private static String id(ScanResult scan, Source source, MissionTemplate content) {
        String identity = token(scan.scanId()) + token(source.device().ip()) + token(source.finding().code())
                + token(source.finding().port() == null ? null : source.finding().port().toString())
                + token(source.finding().protocol()) + token(content.version());
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(identity.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 is required by Java.", impossible);
        }
    }

    private static String token(String value) {
        return value == null ? "-1:" : value.length() + ":" + value;
    }

    private static int severity(String severity) {
        if (severity == null) {
            return 0;
        }
        return switch (severity.toLowerCase(Locale.ROOT)) {
            case "high" -> 3;
            case "medium" -> 2;
            case "low" -> 1;
            default -> 0;
        };
    }
}
