package com.cyberquest.engine.export;

import java.io.IOException;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/**
 * Scrie CSV identic byte cu byte pe Windows si Ubuntu:
 * UTF-8 fara BOM, sfarsit de linie mereu "\n" (niciodata System.lineSeparator()),
 * ghilimele doar cand e nevoie (RFC 4180), null = camp gol.
 *
 * <p>Ordinea randurilor nu se schimba aici: sortati inainte (vezi {@link IpOrder}).
 * Valorile se scriu exact cum sunt (fara prefixe anti-formula), ca CSV-ul sa fie comparabil cu cel asteptat.
 */
public final class CsvWriter {

    public static final String EOL = "\n";

    private CsvWriter() {
    }

    public static void write(Path file, List<String> header, List<? extends List<?>> rows) throws IOException {
        Path parent = file.toAbsolutePath().getParent();
        if (parent != null) {
            Files.createDirectories(parent);
        }
        try (Writer w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            w.write(toCsv(header, rows));
        }
    }

    public static String toCsv(List<String> header, List<? extends List<?>> rows) {
        StringBuilder sb = new StringBuilder();
        line(sb, header);
        for (List<?> row : rows) {
            line(sb, row);
        }
        return sb.toString();
    }

    private static void line(StringBuilder sb, List<?> fields) {
        for (int i = 0; i < fields.size(); i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(escape(fields.get(i)));
        }
        sb.append(EOL);
    }

    static String escape(Object value) {
        if (value == null) {
            return "";
        }
        // String.valueOf pe Integer/Long nu depinde de Locale; nu folositi String.format pentru numere.
        String s = String.valueOf(value);
        boolean quote = s.indexOf(',') >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0 || s.indexOf('\r') >= 0;
        return quote ? '"' + s.replace("\"", "\"\"") + '"' : s;
    }
}
