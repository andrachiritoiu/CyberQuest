package com.cyberquest.engine.analysis;

import com.cyberquest.engine.batch.BatchAnalyzer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * Audit pe catalogul din brief (15 coduri), prin acelasi lant ca CLI-ul (parser -> reguli -> scor).
 * Fiecare caz: porturile unui singur device -> findings asteptate "port:COD:severitate:puncte" si scorul.
 * Exemple sintetice, nu fisiere oficiale V1..V7.
 */
class BriefRulesAuditTest {

    /** Device cu vendor MAC, ca UNKNOWN_DEVICE sa nu apara decat in cazurile lui. */
    private static final String MAC = "<address addr=\"00:11:22:33:44:55\" addrtype=\"mac\" vendor=\"Acme\"/>";

    @TempDir
    Path tmp;

    static String port(String proto, int number, String state, String service) {
        return port(proto, number, state, service, "", null);
    }

    static String port(String proto, int number, String state, String service, String extra, String title) {
        return "<port protocol=\"" + proto + "\" portid=\"" + number + "\"><state state=\"" + state + "\"/>"
                + "<service name=\"" + service + "\"" + extra + "/>"
                + (title == null ? "" : "<script id=\"http-title\" output=\"" + title + "\"/>") + "</port>";
    }

    static String tcp(int number, String service) {
        return port("tcp", number, "open", service);
    }

    static String version(String product, String version) {
        return " product=\"" + product + "\" version=\"" + version + "\"";
    }

    static Arguments row(String description, String identity, String ports, int score, String... expected) {
        return Arguments.of(description, identity, ports, score, List.of(expected));
    }

    static Stream<Arguments> cases() {
        return Stream.of(
                // High / 20, dupa numele serviciului
                row("TELNET_OPEN: telnet", MAC, tcp(23, "telnet"), 80, "23:TELNET_OPEN:high:20"),
                row("RDP_EXPOSED: ms-wbt-server", MAC, tcp(3389, "ms-wbt-server"), 80, "3389:RDP_EXPOSED:high:20"),
                row("VNC_EXPOSED: vnc", MAC, tcp(5900, "vnc"), 80, "5900:VNC_EXPOSED:high:20"),
                row("DB_EXPOSED: mysql, postgresql, redis, mongodb", MAC,
                        tcp(3306, "mysql") + tcp(5432, "postgresql") + tcp(6379, "redis") + tcp(27017, "mongodb"), 20,
                        "3306:DB_EXPOSED:high:20", "5432:DB_EXPOSED:high:20", "6379:DB_EXPOSED:high:20",
                        "27017:DB_EXPOSED:high:20"),
                row("CAMERA_STREAM_EXPOSED: rtsp", MAC, tcp(554, "rtsp"), 80, "554:CAMERA_STREAM_EXPOSED:high:20"),
                // OUTDATED_SERVICE se adauga in plus fata de finding-ul serviciului
                row("vsftpd 2.3.4 da doua findings", MAC, port("tcp", 21, "open", "ftp", version("vsftpd", "2.3.4"), null), 70,
                        "21:OUTDATED_SERVICE:high:20", "21:FTP_CLEARTEXT:medium:10"),
                row("vsftpd 3.0.3 nu e outdated", MAC, port("tcp", 21, "open", "ftp", version("vsftpd", "3.0.3"), null), 90,
                        "21:FTP_CLEARTEXT:medium:10"),
                row("OpenSSH 7.3p1 < 7.4", MAC, port("tcp", 22, "open", "ssh", version("OpenSSH", "7.3p1"), null), 80,
                        "22:OUTDATED_SERVICE:high:20", "22:SSH_OPEN:info:0"),
                row("OpenSSH 7.4 nu e outdated", MAC, port("tcp", 22, "open", "ssh", version("OpenSSH", "7.4"), null), 100,
                        "22:SSH_OPEN:info:0"),
                row("Apache httpd 2.2.34 <= 2.2.x", MAC,
                        port("tcp", 80, "open", "http", version("Apache httpd", "2.2.34"), null), 80,
                        "80:OUTDATED_SERVICE:high:20"),
                row("Apache httpd 2.4.1 nu e outdated", MAC,
                        port("tcp", 80, "open", "http", version("Apache httpd", "2.4.1"), null), 100),
                row("IIS 7.5 <= 7.5", MAC,
                        port("tcp", 80, "open", "http", version("Microsoft IIS httpd", "7.5"), null), 80,
                        "80:OUTDATED_SERVICE:high:20"),
                row("IIS 8.0 nu e outdated", MAC,
                        port("tcp", 80, "open", "http", version("Microsoft IIS httpd", "8.0"), null), 100),
                row("Samba 3.6.25 <= 3.x, plus SMB", MAC,
                        port("tcp", 445, "open", "microsoft-ds", version("Samba smbd", "3.6.25"), null), 70,
                        "445:OUTDATED_SERVICE:high:20", "445:SMB_EXPOSED:medium:10"),
                row("Samba 4.15 nu e outdated", MAC,
                        port("tcp", 445, "open", "microsoft-ds", version("Samba smbd", "4.15.13"), null), 90,
                        "445:SMB_EXPOSED:medium:10"),
                // Medium / 10
                row("FTP_CLEARTEXT: ftp", MAC, tcp(21, "ftp"), 90, "21:FTP_CLEARTEXT:medium:10"),
                row("HTTP_ADMIN_CLEARTEXT: http fara SSL, titlu cu login", MAC,
                        port("tcp", 80, "open", "http", "", "Router Login"), 90, "80:HTTP_ADMIN_CLEARTEXT:medium:10"),
                row("HTTP admin: fiecare cuvant cheie (admin, config, setup, settings)", MAC,
                        port("tcp", 81, "open", "http", "", "ADMIN panel") + port("tcp", 82, "open", "http", "", "Config")
                                + port("tcp", 83, "open", "http", "", "Setup wizard")
                                + port("tcp", 84, "open", "http", "", "Settings"), 60,
                        "81:HTTP_ADMIN_CLEARTEXT:medium:10", "82:HTTP_ADMIN_CLEARTEXT:medium:10",
                        "83:HTTP_ADMIN_CLEARTEXT:medium:10", "84:HTTP_ADMIN_CLEARTEXT:medium:10"),
                row("HTTPS pe 443 nu e finding", MAC, port("tcp", 443, "open", "https", "", "Admin login"), 100),
                row("http cu tunel ssl pe 8443 nu e finding", MAC,
                        port("tcp", 8443, "open", "http", " tunnel=\"ssl\"", "Router login"), 100),
                row("http fara titlu de admin nu e finding", MAC, port("tcp", 80, "open", "http", "", "Welcome"), 100),
                row("SMB: 445 si 139 deschise = un singur finding, pe 445", MAC,
                        tcp(139, "netbios-ssn") + tcp(445, "microsoft-ds"), 90, "445:SMB_EXPOSED:medium:10"),
                row("SMB: doar 139 deschis = finding pe 139", MAC,
                        tcp(139, "netbios-ssn") + port("tcp", 445, "filtered", "microsoft-ds"), 90,
                        "139:SMB_EXPOSED:medium:10"),
                row("MQTT_EXPOSED: mqtt", MAC, tcp(1883, "mqtt"), 90, "1883:MQTT_EXPOSED:medium:10"),
                row("MQTT: alt nume de serviciu (mosquitto) nu e in brief", MAC, tcp(1883, "mosquitto"), 100),
                row("UPNP_EXPOSED: upnp pe UDP", MAC, port("udp", 1900, "open", "upnp"), 90,
                        "1900:UPNP_EXPOSED:medium:10"),
                row("upnp pe TCP nu e UPNP_EXPOSED", MAC, tcp(1900, "upnp"), 100),
                row("SNMP_EXPOSED: snmp pe UDP", MAC, port("udp", 161, "open", "snmp"), 90,
                        "161:SNMP_EXPOSED:medium:10"),
                row("snmp pe TCP nu e SNMP_EXPOSED", MAC, tcp(161, "snmp"), 100),
                // Low / 5 si Info / 0
                row("PRINTER_RAW_EXPOSED: jetdirect", MAC, tcp(9100, "jetdirect"), 95,
                        "9100:PRINTER_RAW_EXPOSED:low:5"),
                row("UNKNOWN_DEVICE: fara vendor si fara hostname, port deschis, port gol", "", tcp(22, "ssh"), 95,
                        "-:UNKNOWN_DEVICE:low:5", "22:SSH_OPEN:info:0"),
                row("hostname din XML impiedica UNKNOWN_DEVICE",
                        "<hostnames><hostname name=\"printer.lan\" type=\"PTR\"/></hostnames>", tcp(22, "ssh"), 100,
                        "22:SSH_OPEN:info:0"),
                row("MAC fara vendor, fara hostname = UNKNOWN_DEVICE",
                        "<address addr=\"72:22:FE:FB:14:64\" addrtype=\"mac\"/>", tcp(22, "ssh"), 95,
                        "-:UNKNOWN_DEVICE:low:5", "22:SSH_OPEN:info:0"),
                row("UNKNOWN_DEVICE cere un port open (filtered nu ajunge)", "",
                        port("tcp", 23, "filtered", "telnet"), 100),
                row("SSH_OPEN: ssh, 0 puncte", MAC, tcp(22, "ssh"), 100, "22:SSH_OPEN:info:0"),
                // Capcane din brief
                row("3306 si 9306 filtered nu sunt open", MAC,
                        port("tcp", 3306, "filtered", "mysql") + port("tcp", 9306, "filtered", "mysql"), 100),
                row("open|filtered si closed sunt ignorate", MAC,
                        port("udp", 161, "open|filtered", "snmp") + port("udp", 1900, "closed", "upnp"), 100),
                row("8008/8009/631 nu sunt in catalog", MAC,
                        port("tcp", 8008, "open", "http", "", null) + tcp(8009, "ajp13") + tcp(631, "ipp"), 100),
                row("fara ghicit dupa numarul portului", MAC,
                        tcp(23, "unknown") + tcp(3389, "tcpwrapped") + tcp(1883, "unknown"), 100),
                row("scorul nu scade sub 0", MAC,
                        tcp(23, "telnet") + tcp(3389, "ms-wbt-server") + tcp(5900, "vnc") + tcp(3306, "mysql")
                                + tcp(554, "rtsp") + tcp(6379, "redis"), 0,
                        "23:TELNET_OPEN:high:20", "554:CAMERA_STREAM_EXPOSED:high:20", "3306:DB_EXPOSED:high:20",
                        "3389:RDP_EXPOSED:high:20", "5900:VNC_EXPOSED:high:20", "6379:DB_EXPOSED:high:20"));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("cases")
    void briefRule(String description, String identity, String ports, int score, List<String> expected)
            throws Exception {
        BatchAnalyzer.Result result = analyze(identity, ports);

        List<String> actual = result.devices().get(0).findings().stream()
                .map(f -> (f.port() == null ? "-" : f.port()) + ":" + f.code() + ":" + f.severity() + ":" + f.points())
                .sorted().toList();
        assertEquals(expected.stream().sorted().toList(), actual, description);
        assertEquals(score, result.networkScore(), description);
    }

    @Test
    void unknownDeviceHasNoPortAndTheCatalogHasFifteenCodes() throws Exception {
        var finding = analyze("", tcp(22, "ssh")).devices().get(0).findings().stream()
                .filter(f -> f.code().equals("UNKNOWN_DEVICE")).findFirst().orElseThrow();
        assertNull(finding.port());
        assertEquals(List.of("TELNET_OPEN", "RDP_EXPOSED", "VNC_EXPOSED", "DB_EXPOSED", "CAMERA_STREAM_EXPOSED",
                        "OUTDATED_SERVICE", "FTP_CLEARTEXT", "HTTP_ADMIN_CLEARTEXT", "SMB_EXPOSED", "MQTT_EXPOSED",
                        "UPNP_EXPOSED", "SNMP_EXPOSED", "PRINTER_RAW_EXPOSED", "UNKNOWN_DEVICE", "SSH_OPEN"),
                OfficialDetectionRules.all().stream().map(rule -> ((OfficialDetectionRules) rule).name()).toList());
    }

    private BatchAnalyzer.Result analyze(String identity, String ports) throws Exception {
        Path dir = Files.createTempDirectory(tmp, "case-");
        Files.writeString(dir.resolve("case.xml"), "<?xml version=\"1.0\"?><nmaprun><host><status state=\"up\"/>"
                + "<address addr=\"10.0.0.5\" addrtype=\"ipv4\"/>" + identity + "<ports>" + ports + "</ports>"
                + "</host></nmaprun>", StandardCharsets.UTF_8);
        BatchAnalyzer.Result result = new BatchAnalyzer().analyze(dir).get(0);
        assertNull(result.error(), result.error());
        return result;
    }
}
