package com.cyberquest.engine.analysis;

import com.cyberquest.engine.Device;
import com.cyberquest.engine.Finding;
import com.cyberquest.engine.Port;
import java.math.BigInteger;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.function.Predicate;
import java.util.regex.Pattern;

/**
 * The 15 rules from the R Systems Hackathon 2026 Participant Brief, pages 8–10.
 * No network access, scoring, or probabilistic classification is performed.
 * Service names and states match exactly; title keywords are case-insensitive.
 *
 * <p>Outdated matching uses exact case-insensitive product labels (including
 * Nmap's Microsoft IIS httpd and Samba smbd labels). Numeric version components
 * determine release families; vendor suffixes such as p1 do not change that
 * family. vsftpd requires the exact version 2.3.4. Unparseable versions do not
 * match, and a missing minor at a minor-version cutoff is not guessed.
 * Evidence identifiers and text use a stable local format, since the brief
 * specifies no evidence serialization format. Severity strings are lowercase,
 * consistent with the brief's findings.csv example.
 */
public enum OfficialDetectionRules implements DetectionRule {
    TELNET_OPEN("high", 20, p -> service(p, "telnet")),
    RDP_EXPOSED("high", 20, p -> service(p, "ms-wbt-server")),
    VNC_EXPOSED("high", 20, p -> service(p, "vnc")),
    DB_EXPOSED("high", 20, p -> service(p, "mysql", "postgresql", "redis", "mongodb")),
    CAMERA_STREAM_EXPOSED("high", 20, p -> service(p, "rtsp")),
    OUTDATED_SERVICE("high", 20, OfficialDetectionRules::isOutdated),
    FTP_CLEARTEXT("medium", 10, p -> service(p, "ftp")),
    HTTP_ADMIN_CLEARTEXT("medium", 10, OfficialDetectionRules::isHttpAdmin),
    SMB_EXPOSED("medium", 10, p -> service(p, "microsoft-ds", "netbios-ssn")),
    // Brief: numai serviciul nmap "mqtt". Un alias (ex. "mosquitto") ar adauga randuri fata de Validation Set.
    MQTT_EXPOSED("medium", 10, p -> service(p, "mqtt")),
    UPNP_EXPOSED("medium", 10, p -> "udp".equals(p.protocol()) && service(p, "upnp")),
    SNMP_EXPOSED("medium", 10, p -> "udp".equals(p.protocol()) && service(p, "snmp")),
    PRINTER_RAW_EXPOSED("low", 5, p -> service(p, "jetdirect")),
    UNKNOWN_DEVICE("low", 5, p -> true),
    SSH_OPEN("info", 0, p -> service(p, "ssh"));

    private static final Comparator<String> TEXT = Comparator.nullsFirst(Comparator.naturalOrder());
    private static final Comparator<Port> PORT_ORDER = Comparator.comparingInt(Port::port)
            .thenComparing(Port::protocol, TEXT)
            .thenComparing(Port::service, TEXT)
            .thenComparing(Port::product, TEXT)
            .thenComparing(Port::serviceVersion, TEXT)
            .thenComparing(Port::httpTitle, TEXT)
            .thenComparing(Port::serviceTunnel, TEXT);
    // Numeric components followed by an optional vendor/release suffix, e.g.
    // OpenSSH 7.3p1 or Apache 2.2.34-ubuntu. No version is inferred if absent.
    private static final Pattern VERSION = Pattern.compile("([0-9]+(?:\\.[0-9]+)*)(?:[A-Za-z+~_-].*)?");

    private final String severity;
    private final int points;
    private final Predicate<Port> matches;

    OfficialDetectionRules(String severity, int points, Predicate<Port> matches) {
        this.severity = severity;
        this.points = points;
        this.matches = matches;
    }

    /** Explicit immutable registration in official catalog order. */
    public static List<DetectionRule> all() {
        return List.of(TELNET_OPEN, RDP_EXPOSED, VNC_EXPOSED, DB_EXPOSED,
                CAMERA_STREAM_EXPOSED, OUTDATED_SERVICE, FTP_CLEARTEXT,
                HTTP_ADMIN_CLEARTEXT, SMB_EXPOSED, MQTT_EXPOSED, UPNP_EXPOSED,
                SNMP_EXPOSED, PRINTER_RAW_EXPOSED, UNKNOWN_DEVICE, SSH_OPEN);
    }

    /** Convenience entry point; the generic engine remains catalog-independent. */
    public static DetectionEngine engine() {
        return new DetectionEngine(all());
    }

    @Override
    public List<Finding> evaluate(Device device) {
        if (this == UNKNOWN_DEVICE) {
            if (missing(device.vendor()) && missing(device.hostname())
                    && device.ports().stream().anyMatch(OfficialDetectionRules::open)) {
                return List.of(new Finding(name(), null, null, severity, points,
                        evidenceId(device, null),
                        "No MAC vendor or hostname reported; at least one port has state=open."));
            }
            return List.of();
        }
        var candidates = device.ports().stream().filter(OfficialDetectionRules::open)
                .filter(matches).sorted(PORT_ORDER).toList();
        if (this == SMB_EXPOSED) {
            return candidates.stream().min(Comparator.comparingInt(OfficialDetectionRules::smbPriority)
                    .thenComparing(PORT_ORDER)).map(p -> List.of(finding(device, p))).orElseGet(List::of);
        }
        // Exact duplicates from repeated port entries are harmless. Conflicting
        // payloads with the same key remain visible to DetectionEngine's check.
        return candidates.stream().map(p -> finding(device, p)).distinct().toList();
    }

    private Finding finding(Device device, Port port) {
        String evidence = "state=" + port.state() + "; service=" + port.service();
        if (this == OUTDATED_SERVICE) {
            evidence += "; product=" + port.product() + "; serviceVersion=" + port.serviceVersion();
        } else if (this == HTTP_ADMIN_CLEARTEXT) {
            evidence += "; serviceTunnel=" + port.serviceTunnel() + "; httpTitle=" + port.httpTitle();
        }
        return new Finding(name(), port.port(), port.protocol(), severity, points,
                evidenceId(device, port), evidence);
    }

    private String evidenceId(Device device, Port port) {
        // Length-prefix text to avoid delimiter collisions, including IPv6.
        return name() + ":" + token(device.ip()) + ":"
                + (port == null ? "device" : token(port.protocol()) + ":" + port.port());
    }

    private static String token(String value) {
        return value == null ? "-1:" : value.length() + ":" + value;
    }

    private static boolean open(Port port) {
        return "open".equals(port.state());
    }

    private static boolean service(Port port, String... names) {
        for (String name : names) {
            if (name.equals(port.service())) {
                return true;
            }
        }
        return false;
    }

    private static boolean missing(String value) {
        return value == null || value.isBlank();
    }

    private static int smbPriority(Port port) {
        return port.port() == 445 ? 0 : port.port() == 139 ? 1 : 2;
    }

    private static boolean isHttpAdmin(Port port) {
        if (!service(port, "http") || port.httpTitle() == null) {
            return false;
        }
        String tunnel = port.serviceTunnel();
        if (tunnel != null && (tunnel.equalsIgnoreCase("ssl") || tunnel.equalsIgnoreCase("tls"))) {
            return false;
        }
        String title = port.httpTitle().toLowerCase(Locale.ROOT);
        return List.of("login", "admin", "config", "setup", "router", "settings")
                .stream().anyMatch(title::contains);
    }

    private static boolean isOutdated(Port port) {
        String product = port.product();
        String version = port.serviceVersion();
        if (missing(product) || missing(version)) {
            return false;
        }
        if (product.equalsIgnoreCase("vsftpd")) {
            return "2.3.4".equals(version);
        }
        var matcher = VERSION.matcher(version);
        if (!matcher.matches()) {
            return false;
        }
        String[] components = matcher.group(1).split("\\.");
        BigInteger major = new BigInteger(components[0]);
        BigInteger minor = components.length > 1 ? new BigInteger(components[1]) : BigInteger.ZERO;
        if (product.equalsIgnoreCase("Samba") || product.equalsIgnoreCase("Samba smbd")) {
            return major.compareTo(BigInteger.valueOf(3)) <= 0;
        }
        // A major-only version at the cutoff does not establish its minor.
        if (components.length == 1) {
            if (product.equalsIgnoreCase("OpenSSH")) {
                return major.compareTo(BigInteger.valueOf(7)) < 0;
            }
            if (product.equalsIgnoreCase("Apache httpd")) {
                return major.compareTo(BigInteger.valueOf(2)) < 0;
            }
            if (product.equalsIgnoreCase("Microsoft IIS") || product.equalsIgnoreCase("Microsoft IIS httpd")) {
                return major.compareTo(BigInteger.valueOf(7)) < 0;
            }
            return false;
        }
        if (product.equalsIgnoreCase("OpenSSH")) {
            return beforeOrEqual(major, minor, 7, 3);
        }
        if (product.equalsIgnoreCase("Apache httpd")) {
            return beforeOrEqual(major, minor, 2, 2);
        }
        // Exact Nmap product labels, not substring/banner guesses.
        if (product.equalsIgnoreCase("Microsoft IIS") || product.equalsIgnoreCase("Microsoft IIS httpd")) {
            return beforeOrEqual(major, minor, 7, 5);
        }
        return false;
    }

    private static boolean beforeOrEqual(BigInteger major, BigInteger minor, int maxMajor, int maxMinor) {
        int comparison = major.compareTo(BigInteger.valueOf(maxMajor));
        return comparison < 0 || comparison == 0 && minor.compareTo(BigInteger.valueOf(maxMinor)) <= 0;
    }
}
