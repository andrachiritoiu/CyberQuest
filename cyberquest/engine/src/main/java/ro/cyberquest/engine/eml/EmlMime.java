package ro.cyberquest.engine.eml;

import java.io.ByteArrayOutputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Parsare manuala a antetelor (RFC 5322) si a structurii MIME (RFC 2045/2046/2231).
 * Textul primit este ISO-8859-1 (un caracter = un octet), deci nu se pierde niciun octet.
 */
final class EmlMime {

    /** Lungimea maxima a unui antet dupa despachetare; restul se ignora. */
    static final int MAX_HEADER_VALUE = 8192;

    private EmlMime() {
    }

    /** @param name litere mici; @param value text ISO-8859-1, despachetat (fara CRLF) */
    record Header(String name, String value) {
    }

    /**
     * @param overflow          au fost mai mult de {@code max} antete
     * @param startsWithHeader prima linie (dupa un eventual "From " mbox) este un antet valid
     */
    record Headers(List<Header> list, boolean overflow, boolean startsWithHeader) {
        String first(String name) {
            for (Header h : list) {
                if (h.name().equals(name)) {
                    return h.value();
                }
            }
            return null;
        }

        List<String> all(String name) {
            List<String> values = new ArrayList<>();
            for (Header h : list) {
                if (h.name().equals(name)) {
                    values.add(h.value());
                }
            }
            return values;
        }

        boolean has(String name) {
            return first(name) != null;
        }
    }

    record Entity(String headerBlock, String body) {
    }

    /** Valoare cu parametri: {@code text/html; charset="utf-8"}. {@code main} are litere mici. */
    record Value(String main, Map<String, String> params) {
    }

    /** Antetele se termina la prima linie goala (CRLF sau LF). */
    static Entity split(String s) {
        int pos = 0;
        int n = s.length();
        while (pos < n) {
            int nl = s.indexOf('\n', pos);
            int lineEnd = nl < 0 ? n : nl;
            int contentEnd = lineEnd > pos && s.charAt(lineEnd - 1) == '\r' ? lineEnd - 1 : lineEnd;
            if (contentEnd == pos) {
                return new Entity(s.substring(0, pos), nl < 0 ? "" : s.substring(nl + 1));
            }
            if (nl < 0) {
                break;
            }
            pos = nl + 1;
        }
        return new Entity(s, "");
    }

    static Headers parseHeaders(String block, int max, boolean skipMboxLine) {
        List<Header> list = new ArrayList<>();
        String name = null;
        StringBuilder value = null;
        boolean overflow = false;
        boolean first = true;
        boolean startsWithHeader = false;
        for (String rawLine : block.split("\n", -1)) {
            String line = rawLine.endsWith("\r") ? rawLine.substring(0, rawLine.length() - 1) : rawLine;
            if (line.isEmpty()) {
                continue;
            }
            if (first && skipMboxLine && line.startsWith("From ")) {
                continue; // linia de separare mbox ("From adresa data"), nu este un antet
            }
            char c0 = line.charAt(0);
            if (c0 == ' ' || c0 == '\t') {
                if (value != null && value.length() < MAX_HEADER_VALUE) {
                    value.append(line, 0, Math.min(line.length(), MAX_HEADER_VALUE - value.length()));
                }
                first = false;
                continue;
            }
            int colon = line.indexOf(':');
            String candidate = colon > 0 ? line.substring(0, colon).strip() : null;
            if (name != null) {
                if (list.size() >= max) {
                    overflow = true;
                    break;
                }
                list.add(new Header(name, value.toString()));
                name = null;
                value = null;
            }
            if (candidate != null && validName(candidate)) {
                if (first) {
                    startsWithHeader = true;
                }
                name = candidate.toLowerCase(Locale.ROOT);
                String v = line.substring(colon + 1);
                value = new StringBuilder(v.substring(0, Math.min(v.length(), MAX_HEADER_VALUE)));
            }
            // altfel: linie stricata in zona de antete; se ignora (tolerant)
            first = false;
        }
        if (name != null) {
            if (list.size() >= max) {
                overflow = true;
            } else {
                list.add(new Header(name, value.toString()));
            }
        }
        return new Headers(List.copyOf(list), overflow, startsWithHeader);
    }

    /** RFC 5322: caractere tiparibile ASCII (33-126), fara ':'. */
    private static boolean validName(String name) {
        if (name.isEmpty() || name.length() > 76) {
            return false;
        }
        for (int i = 0; i < name.length(); i++) {
            char c = name.charAt(i);
            if (c < 33 || c > 126 || c == ':') {
                return false;
            }
        }
        return true;
    }

    private static final Pattern MEDIA_TYPE = Pattern.compile("[a-z0-9!#$&^_.+-]+/[a-z0-9!#$&^_.+-]+");

    /** Content-Type; lipsa = text/plain (RFC 2045), invalid = application/octet-stream (nu se decodeaza). */
    static Value contentType(String raw) {
        Value v = parseValue(raw);
        if (v == null) {
            return new Value("text/plain", Map.of());
        }
        if (v.main().length() > 128 || !MEDIA_TYPE.matcher(v.main()).matches()) {
            return new Value("application/octet-stream", v.params());
        }
        return v;
    }

    static Value parseValue(String raw) {
        if (raw == null) {
            return null;
        }
        String v = raw.strip();
        int n = v.length();
        int semi = v.indexOf(';');
        String main = (semi < 0 ? v : v.substring(0, semi)).strip().toLowerCase(Locale.ROOT);
        Map<String, String> params = new HashMap<>();
        int i = semi;
        while (i >= 0 && i < n && params.size() < 64) {
            i++; // ';'
            while (i < n && Character.isWhitespace(v.charAt(i))) {
                i++;
            }
            int nameStart = i;
            while (i < n && v.charAt(i) != '=' && v.charAt(i) != ';') {
                i++;
            }
            String name = v.substring(nameStart, i).strip().toLowerCase(Locale.ROOT);
            if (i >= n || v.charAt(i) == ';') {
                continue;
            }
            i++; // '='
            while (i < n && Character.isWhitespace(v.charAt(i))) {
                i++;
            }
            String value;
            if (i < n && v.charAt(i) == '"') {
                StringBuilder sb = new StringBuilder();
                i++;
                while (i < n && v.charAt(i) != '"') {
                    if (v.charAt(i) == '\\' && i + 1 < n) {
                        i++;
                    }
                    sb.append(v.charAt(i));
                    i++;
                }
                value = sb.toString();
                int next = i < n ? v.indexOf(';', i) : -1;
                i = next < 0 ? n : next;
            } else {
                int next = v.indexOf(';', i);
                value = v.substring(i, next < 0 ? n : next).strip();
                i = next < 0 ? n : next;
            }
            if (!name.isEmpty()) {
                params.putIfAbsent(name, value);
            }
        }
        return new Value(main, Map.copyOf(params));
    }

    /**
     * Un parametru decodat: simplu (cu eventuale cuvinte codate RFC 2047), extins {@code name*=utf-8''...}
     * sau in bucati {@code name*0*=...; name*1*=...} (RFC 2231).
     */
    static String param(Value v, String name) {
        if (v == null) {
            return null;
        }
        Map<String, String> p = v.params();
        String plain = p.get(name);
        if (plain != null) {
            return EmlText.decodeEncodedWords(EmlText.utf8(plain));
        }
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        Charset[] cs = {StandardCharsets.UTF_8};
        String single = p.get(name + "*");
        if (single != null) {
            appendExtended(single, true, cs, bytes);
            return new String(bytes.toByteArray(), cs[0]);
        }
        boolean any = false;
        for (int i = 0; i < 32; i++) {
            String ext = p.get(name + "*" + i + "*");
            String lit = p.get(name + "*" + i);
            if (ext == null && lit == null) {
                break;
            }
            any = true;
            if (ext != null) {
                appendExtended(ext, i == 0, cs, bytes);
            } else {
                bytes.writeBytes(lit.getBytes(StandardCharsets.ISO_8859_1));
            }
        }
        return any ? new String(bytes.toByteArray(), cs[0]) : null;
    }

    private static void appendExtended(String value, boolean first, Charset[] cs, ByteArrayOutputStream out) {
        String v = value;
        if (first) {
            int q1 = v.indexOf('\'');
            int q2 = q1 < 0 ? -1 : v.indexOf('\'', q1 + 1);
            if (q2 > 0) {
                cs[0] = EmlText.charset(v.substring(0, q1), StandardCharsets.UTF_8);
                v = v.substring(q2 + 1);
            }
        }
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (c == '%' && i + 2 < v.length() && EmlText.hex(v.charAt(i + 1)) >= 0 && EmlText.hex(v.charAt(i + 2)) >= 0) {
                out.write(EmlText.hex(v.charAt(i + 1)) * 16 + EmlText.hex(v.charAt(i + 2)));
                i += 2;
            } else {
                out.write(c <= 0xFF ? c : '?');
            }
        }
    }

    /** RFC 2046: 1-70 caractere, fara CR/LF. */
    static boolean validBoundary(String boundary) {
        return boundary != null && !boundary.isEmpty() && boundary.length() <= 70
                && boundary.indexOf('\r') < 0 && boundary.indexOf('\n') < 0;
    }

    /**
     * Partile unui corp multipart (fara preambul si epilog). Fara delimitatorul de final, ultima parte
     * merge pana la capatul corpului. Se opreste dupa {@code max} parti.
     */
    static List<String> parts(String body, String boundary, int max) {
        String delimiter = "--" + boundary;
        List<String> parts = new ArrayList<>();
        int n = body.length();
        int pos = 0;
        int partStart = -1;
        while (pos < n) {
            int nl = body.indexOf('\n', pos);
            int lineEnd = nl < 0 ? n : nl;
            if (body.startsWith(delimiter, pos)) {
                String rest = body.substring(pos + delimiter.length(), lineEnd).stripTrailing();
                boolean close = rest.equals("--");
                if (close || rest.isEmpty()) {
                    if (partStart >= 0) {
                        int end = pos - 1; // '\n' dinaintea delimitatorului apartine delimitatorului
                        if (end > partStart && body.charAt(end - 1) == '\r') {
                            end--;
                        }
                        parts.add(body.substring(partStart, Math.max(partStart, end)));
                        if (parts.size() >= max) {
                            return parts;
                        }
                    }
                    if (close) {
                        return parts;
                    }
                    partStart = nl < 0 ? n : nl + 1;
                }
            }
            if (nl < 0) {
                break;
            }
            pos = nl + 1;
        }
        if (partStart >= 0 && partStart < n) {
            parts.add(body.substring(partStart));
        }
        return parts;
    }
}
