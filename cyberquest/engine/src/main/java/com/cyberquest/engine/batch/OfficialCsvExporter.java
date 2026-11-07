package com.cyberquest.engine.batch;

import com.cyberquest.engine.Finding;
import com.cyberquest.engine.export.CsvWriter;
import com.cyberquest.engine.export.IpOrder;
import java.io.BufferedWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Official columns only, UTF-8 without BOM, RFC 4180 quoting.
 * Records end with "\n" (CsvWriter.EOL) on every OS: team rule for byte-identical CSVs on Windows and
 * Ubuntu, consistent with .gitattributes (*.csv eol=lf).
 * TODO(confirm cu B): daca expected_*.csv oficiale folosesc CRLF, se schimba doar CsvWriter.EOL.
 */
public final class OfficialCsvExporter {
    private static final Comparator<String> TEXT = Comparator.nullsFirst(Comparator.naturalOrder());
    private record Row(String file, String ip, Finding finding) { }

    /**
     * Orders files lexically; findings by filename, numeric IP (IpOrder), numeric port
     * (device-level first), code, severity, then protocol as a stable tie-break.
     * Every finding is exported, even when distinct protocols yield identical
     * visible rows because the official schema has no protocol column.
     *
     * <p>Writes fresh temporary files before replacing each output entry. This
     * avoids truncating inputs through existing output symlinks or hard links.
     * The two replacements are not a single transaction: an output I/O failure
     * is fatal and must be corrected before rerunning the batch.
     */
    public void write(List<BatchAnalyzer.Result> results, Path outputDirectory) throws IOException {
        Files.createDirectories(outputDirectory);
        Path findingsTemp = Files.createTempFile(outputDirectory, ".findings-", ".tmp");
        Path scoresTemp = null;
        try {
            scoresTemp = Files.createTempFile(outputDirectory, ".scores-", ".tmp");
            writeFindings(results, findingsTemp);
            writeScores(results, scoresTemp);
            Files.move(findingsTemp, outputDirectory.resolve("findings.csv"), StandardCopyOption.REPLACE_EXISTING);
            Files.move(scoresTemp, outputDirectory.resolve("scores.csv"), StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(findingsTemp);
            if (scoresTemp != null) {
                Files.deleteIfExists(scoresTemp);
            }
        }
    }

    private static void writeFindings(List<BatchAnalyzer.Result> results, Path path) throws IOException {
        List<Row> rows = new ArrayList<>();
        for (var result : results) {
            if (result.error() == null) {
                for (var device : result.devices()) {
                    for (var finding : device.findings()) {
                        rows.add(new Row(result.file(), device.ip(), finding));
                    }
                }
            }
        }
        rows.sort(Comparator.comparing(Row::file)
                .thenComparing(Row::ip, IpOrder.COMPARATOR)
                .thenComparing(row -> row.finding().port(), Comparator.nullsFirst(Comparator.naturalOrder()))
                .thenComparing(row -> row.finding().code(), TEXT)
                .thenComparing(row -> row.finding().severity(), TEXT)
                .thenComparing(row -> row.finding().protocol(), TEXT));
        try (var writer = Files.newBufferedWriter(path, StandardCharsets.UTF_8)) {
            row(writer, "file", "ip", "port", "finding_code", "severity");
            for (Row value : rows) {
                Finding finding = value.finding();
                row(writer, value.file(), value.ip(), finding.port() == null ? "" : finding.port().toString(),
                        finding.code(), finding.severity());
            }
        }
    }

    private static void writeScores(List<BatchAnalyzer.Result> results, Path path) throws IOException {
        try (var writer = Files.newBufferedWriter(path, StandardCharsets.UTF_8)) {
            row(writer, "file", "network_score");
            for (var result : results.stream().sorted(Comparator.comparing(BatchAnalyzer.Result::file)).toList()) {
                row(writer, result.file(), result.error() == null ? result.networkScore().toString() : "ERROR");
            }
        }
    }

    private static void row(BufferedWriter writer, String... fields) throws IOException {
        for (int index = 0; index < fields.length; index++) {
            if (index > 0) {
                writer.write(',');
            }
            String field = fields[index] == null ? "" : fields[index];
            if (field.indexOf(',') >= 0 || field.indexOf('"') >= 0
                    || field.indexOf('\r') >= 0 || field.indexOf('\n') >= 0) {
                writer.write('"');
                writer.write(field.replace("\"", "\"\""));
                writer.write('"');
            } else {
                writer.write(field);
            }
        }
        writer.write(CsvWriter.EOL);
    }
}
