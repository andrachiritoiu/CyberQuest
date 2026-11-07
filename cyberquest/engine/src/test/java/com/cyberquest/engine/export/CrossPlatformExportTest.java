package com.cyberquest.engine.export;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CrossPlatformExportTest {

    @TempDir
    Path tmp;

    @Test
    void csvBytesAreFixed() throws Exception {
        Path out = tmp.resolve("results/findings.csv");
        CsvWriter.write(out, List.of("file", "ip", "port", "code", "note"), List.of(
                Arrays.asList("V1.xml", "192.168.1.2", 23, "TELNET_OPEN", "rețea, „sufragerie”"),
                Arrays.asList("V1.xml", "192.168.1.9", null, "UNKNOWN_DEVICE", "spune \"salut\"")));

        byte[] bytes = Files.readAllBytes(out);
        String expected = "file,ip,port,code,note\n"
                + "V1.xml,192.168.1.2,23,TELNET_OPEN,\"rețea, „sufragerie”\"\n"
                + "V1.xml,192.168.1.9,,UNKNOWN_DEVICE,\"spune \"\"salut\"\"\"\n";
        assertArrayEquals(expected.getBytes(StandardCharsets.UTF_8), bytes);
        for (byte b : bytes) {
            assertTrue(b != '\r', "CSV-ul nu are voie sa contina \\r");
        }
        assertFalse(bytes.length >= 3 && bytes[0] == (byte) 0xEF && bytes[1] == (byte) 0xBB, "fara BOM UTF-8");
    }

    @Test
    void ipOrderIsNumeric() {
        List<String> ips = new ArrayList<>(List.of("192.168.1.10", "10.0.0.1", "fe80::1", "192.168.1.2",
                "not-an-ip", "192.168.1.100", "FE80::0"));
        ips.add(null);
        ips.sort(IpOrder.COMPARATOR);
        assertEquals(Arrays.asList("10.0.0.1", "192.168.1.2", "192.168.1.10", "192.168.1.100",
                "FE80::0", "fe80::1", "not-an-ip", null), ips);
    }

    @Test
    void orderDoesNotDependOnDefaultLocale() {
        Locale original = Locale.getDefault();
        try {
            List<String> results = new ArrayList<>();
            for (Locale l : List.of(Locale.ROOT, Locale.forLanguageTag("tr-TR"), Locale.forLanguageTag("ro-RO"),
                    Locale.forLanguageTag("de-DE"))) {
                Locale.setDefault(l);
                List<List<Object>> rows = new ArrayList<>(List.of(
                        List.of("v2.xml", "192.168.1.10", 445, "SMB_EXPOSED"),
                        List.of("V1.xml", "192.168.1.2", 80, "HTTP_ADMIN_CLEARTEXT"),
                        List.of("V1.xml", "192.168.1.2", 23, "TELNET_OPEN"),
                        List.of("V1.xml", "192.168.1.10", 23, "TELNET_OPEN")));
                rows.sort(Comparator.<List<Object>, String>comparing(r -> (String) r.get(0))
                        .thenComparing(r -> (String) r.get(1), IpOrder.COMPARATOR)
                        .thenComparing(r -> (Integer) r.get(2))
                        .thenComparing(r -> (String) r.get(3)));
                results.add(CsvWriter.toCsv(List.of("file", "ip", "port", "code"), rows));
            }
            for (String r : results) {
                assertEquals(results.get(0), r);
            }
            assertTrue(results.get(0).startsWith("file,ip,port,code\nV1.xml,192.168.1.2,23,"), results.get(0));
        } finally {
            Locale.setDefault(original);
        }
    }
}
