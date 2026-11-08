package com.cyberquest.engine.batch;

import com.cyberquest.engine.CyberQuestCli;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * NFR-10: CLI-ul real (FR-15) pe Validation Set-ul oficial V1..V7.
 *
 * <p>Fisierele oficiale NU sunt in repo si nu se inventeaza. Testul cauta, ca scripts/check.sh:
 * {@code -Dcyberquest.validation.dir} / {@code CYBERQUEST_VALIDATION_DIR}, {@code fixtures/validation},
 * {@code ../RSH2026_public_validation_set/public_validation_set}. Fara fisiere, testul este omis explicit
 * (JUnit "skipped") cu motivul afisat; cu fisiere, ruleaza automat.
 */
class OfficialValidationSetTest {

    /** Scorurile din brief ("Validation Set"), cu numele exacte ale fisierelor. */
    private static final Map<String, String> EXPECTED_SCORES = new LinkedHashMap<>();

    static {
        EXPECTED_SCORES.put("V1_home_basic.xml", "90");
        EXPECTED_SCORES.put("V2_smart_home.xml", "40");
        EXPECTED_SCORES.put("V3_small_office.xml", "45");
        EXPECTED_SCORES.put("V4_legacy.xml", "25");
        EXPECTED_SCORES.put("V5_nonstandard_ports.xml", "50");
        EXPECTED_SCORES.put("V6a_before.xml", "60");
        EXPECTED_SCORES.put("V6b_after.xml", "100");
        EXPECTED_SCORES.put("V7_broken.xml", "ERROR");
    }

    /**
     * Cele 24 de randuri asteptate, transcrise din tabelul brief-ului (ip:port cod; toate in 192.168.1.0/24;
     * severitatea din catalog). Capcanele din brief nu apar: HTTPS pe 443/8443, 8008/8009, 631, 3306 filtered.
     */
    private static final List<String> EXPECTED_FINDINGS = List.of(
            "V1_home_basic.xml,192.168.1.1,80,HTTP_ADMIN_CLEARTEXT,medium",
            "V2_smart_home.xml,192.168.1.1,80,HTTP_ADMIN_CLEARTEXT,medium",
            "V2_smart_home.xml,192.168.1.1,1900,UPNP_EXPOSED,medium",
            "V2_smart_home.xml,192.168.1.40,554,CAMERA_STREAM_EXPOSED,high",
            "V2_smart_home.xml,192.168.1.40,80,HTTP_ADMIN_CLEARTEXT,medium",
            "V2_smart_home.xml,192.168.1.41,1883,MQTT_EXPOSED,medium",
            "V3_small_office.xml,192.168.1.10,9100,PRINTER_RAW_EXPOSED,low",
            "V3_small_office.xml,192.168.1.20,445,SMB_EXPOSED,medium",
            "V3_small_office.xml,192.168.1.20,22,SSH_OPEN,info",
            "V3_small_office.xml,192.168.1.30,3389,RDP_EXPOSED,high",
            "V3_small_office.xml,192.168.1.40,22,SSH_OPEN,info",
            "V3_small_office.xml,192.168.1.40,3306,DB_EXPOSED,high",
            "V4_legacy.xml,192.168.1.1,23,TELNET_OPEN,high",
            "V4_legacy.xml,192.168.1.1,161,SNMP_EXPOSED,medium",
            "V4_legacy.xml,192.168.1.1,80,HTTP_ADMIN_CLEARTEXT,medium",
            "V4_legacy.xml,192.168.1.60,21,FTP_CLEARTEXT,medium",
            "V4_legacy.xml,192.168.1.60,21,OUTDATED_SERVICE,high",
            "V4_legacy.xml,192.168.1.99,,UNKNOWN_DEVICE,low",
            "V5_nonstandard_ports.xml,192.168.1.5,2323,TELNET_OPEN,high",
            "V5_nonstandard_ports.xml,192.168.1.6,8081,HTTP_ADMIN_CLEARTEXT,medium",
            "V5_nonstandard_ports.xml,192.168.1.7,6380,DB_EXPOSED,high",
            "V6a_before.xml,192.168.1.1,80,HTTP_ADMIN_CLEARTEXT,medium",
            "V6a_before.xml,192.168.1.1,1900,UPNP_EXPOSED,medium",
            "V6a_before.xml,192.168.1.30,23,TELNET_OPEN,high");

    @TempDir
    Path tmp;

    @Test
    void cliMatchesTheOfficialValidationSet() throws IOException {
        Optional<Path> found = validationDir();
        Assumptions.assumeTrue(found.isPresent(),
                "IGNORAT: Validation Set-ul oficial lipseste. Pune " + String.join(", ", EXPECTED_SCORES.keySet())
                        + " (optional si expected_findings.csv, expected_scores.csv) in cyberquest/fixtures/validation/"
                        + " sau seteaza CYBERQUEST_VALIDATION_DIR.");
        Path dir = found.get();

        // Doar se copiaza; fisierele oficiale nu se modifica.
        Path in = Files.createDirectories(tmp.resolve("in"));
        try (Stream<Path> xmls = Files.list(dir)) {
            for (Path xml : xmls.filter(OfficialValidationSetTest::isFixtureXml).toList()) {
                Files.copy(xml, in.resolve(xml.getFileName()));
            }
        }
        Path out = tmp.resolve("out");
        ByteArrayOutputStream stdout = new ByteArrayOutputStream();
        ByteArrayOutputStream stderr = new ByteArrayOutputStream();
        int exit = CyberQuestCli.run(new String[] {in.toString(), out.toString()},
                new PrintStream(stdout, true, StandardCharsets.UTF_8),
                new PrintStream(stderr, true, StandardCharsets.UTF_8));

        // V7 trunchiat: fara exceptie, exit 0, iar restul fisierelor sunt procesate.
        assertEquals(0, exit, stderr.toString(StandardCharsets.UTF_8));

        List<List<String>> scores = rows(out.resolve("scores.csv"));
        assertEquals(List.of("file", "network_score"), scores.get(0));
        assertEquals(EXPECTED_SCORES.size(), scores.size() - 1, "un rand de scor per fisier V1..V7: " + scores);
        for (Map.Entry<String, String> expected : EXPECTED_SCORES.entrySet()) {
            List<List<String>> matching = scores.stream().skip(1)
                    .filter(row -> row.get(0).equals(expected.getKey())).toList();
            assertEquals(1, matching.size(), "fisier " + expected.getKey() + ": " + scores);
            assertEquals(expected.getValue(), matching.get(0).get(1), "scor pentru " + expected.getKey());
        }

        List<List<String>> findings = rows(out.resolve("findings.csv"));
        assertEquals(List.of("file", "ip", "port", "finding_code", "severity"), findings.get(0));
        // Cele 24 de randuri din brief, fara lipsuri si fara randuri in plus.
        List<List<String>> briefRows = new ArrayList<>();
        briefRows.add(findings.get(0));
        EXPECTED_FINDINGS.forEach(row -> briefRows.add(List.of(row.split(",", -1))));
        assertEquals(24, EXPECTED_FINDINGS.size());
        assertSameRows(briefRows, findings, "findings.csv vs brief");

        // Cu fisierele oficiale de rezultate: aceleasi randuri, fara lipsuri si fara randuri in plus.
        Path expectedFindings = dir.resolve("expected_findings.csv");
        if (Files.exists(expectedFindings)) {
            assertSameRows(rows(expectedFindings), findings, "findings.csv");
        }
        Path expectedScores = dir.resolve("expected_scores.csv");
        if (Files.exists(expectedScores)) {
            assertSameRows(rows(expectedScores), scores, "scores.csv");
        }
    }

    private static boolean isFixtureXml(Path path) {
        String name = path.getFileName().toString();
        return name.startsWith("V") && name.contains("_") && name.endsWith(".xml");
    }

    /** Multimi egale de randuri (CRLF/LF si ordinea nu conteaza; scripts/check.sh verifica si ordinea). */
    private static void assertSameRows(List<List<String>> expected, List<List<String>> actual, String label) {
        List<String> want = expected.stream().map(row -> String.join(",", row)).sorted().toList();
        List<String> got = actual.stream().map(row -> String.join(",", row)).sorted().toList();
        if (!want.equals(got)) {
            List<String> missing = new ArrayList<>(want);
            got.forEach(missing::remove);
            List<String> extra = new ArrayList<>(got);
            want.forEach(extra::remove);
            fail(label + ": lipsesc " + missing + "; in plus " + extra);
        }
    }

    /** CSV minimal (RFC 4180): campuri intre ghilimele, ghilimele dublate, CRLF sau LF. */
    static List<List<String>> rows(Path csv) throws IOException {
        String text = Files.readString(csv, StandardCharsets.UTF_8);
        if (text.startsWith("﻿")) {
            text = text.substring(1);
        }
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (quoted) {
                if (c == '"' && i + 1 < text.length() && text.charAt(i + 1) == '"') {
                    field.append('"');
                    i++;
                } else if (c == '"') {
                    quoted = false;
                } else {
                    field.append(c);
                }
            } else if (c == '"') {
                quoted = true;
            } else if (c == ',') {
                row.add(field.toString());
                field.setLength(0);
            } else if (c == '\r' || c == '\n') {
                if (c == '\r' && i + 1 < text.length() && text.charAt(i + 1) == '\n') {
                    i++;
                }
                row.add(field.toString());
                field.setLength(0);
                rows.add(row);
                row = new ArrayList<>();
            } else {
                field.append(c);
            }
        }
        if (field.length() > 0 || !row.isEmpty()) {
            row.add(field.toString());
            rows.add(row);
        }
        return rows;
    }

    private static Optional<Path> validationDir() {
        List<String> candidates = new ArrayList<>();
        String property = System.getProperty("cyberquest.validation.dir");
        if (property != null && !property.isBlank()) {
            candidates.add(property);
        }
        String env = System.getenv("CYBERQUEST_VALIDATION_DIR");
        if (env != null && !env.isBlank()) {
            candidates.add(env);
        }
        // Directorul de lucru al testelor engine este cyberquest/engine.
        candidates.add("../fixtures/validation");
        candidates.add("fixtures/validation");
        candidates.add("../../RSH2026_public_validation_set/public_validation_set");
        candidates.add("../../../RSH2026_public_validation_set/public_validation_set");
        for (String candidate : candidates) {
            Path dir = Path.of(candidate);
            if (Files.isDirectory(dir) && EXPECTED_SCORES.keySet().stream().anyMatch(f -> Files.exists(dir.resolve(f)))) {
                return Optional.of(dir);
            }
        }
        return Optional.empty();
    }
}
