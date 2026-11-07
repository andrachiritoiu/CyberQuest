package ro.cyberquest.engine.eml;

import java.io.ByteArrayOutputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Base64;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Text nesigur din e-mail: curatare, limitare, decodari manuale (RFC 2047, quoted-printable, entitati HTML). */
final class EmlText {

    private EmlText() {
    }

    /**
     * Elimina caracterele de control, de formatare (bidi, zero-width) si surogatii izolati, comprima spatiile
     * si limiteaza la {@code max} caractere Unicode (cu "…" la final daca s-a taiat). Text gol -> null.
     */
    static String clean(String s, int max) {
        if (s == null) {
            return null;
        }
        StringBuilder out = new StringBuilder(Math.min(s.length(), 1024));
        int count = 0;
        boolean pendingSpace = false;
        boolean truncated = false;
        int i = 0;
        while (i < s.length()) {
            int cp = s.codePointAt(i);
            i += Character.charCount(cp);
            if (Character.isWhitespace(cp) || Character.isSpaceChar(cp)) {
                pendingSpace = count > 0;
                continue;
            }
            int type = Character.getType(cp);
            if (type == Character.CONTROL || type == Character.FORMAT || type == Character.SURROGATE) {
                continue;
            }
            int needed = pendingSpace ? 2 : 1;
            if (count + needed > max) {
                truncated = true;
                break;
            }
            if (pendingSpace) {
                out.append(' ');
                count++;
                pendingSpace = false;
            }
            out.appendCodePoint(cp);
            count++;
        }
        if (truncated) {
            while (count > max - 1 && out.length() > 0) {
                out.setLength(out.offsetByCodePoints(out.length(), -1));
                count--;
            }
            while (out.length() > 0 && out.charAt(out.length() - 1) == ' ') {
                out.setLength(out.length() - 1);
            }
            out.append('…');
        }
        return out.length() == 0 ? null : out.toString();
    }

    /** Ca {@link #clean}, dar pastreaza finalul (extensia unui nume de fisier ramane vizibila). */
    static String cleanKeepTail(String s, int max) {
        String full = clean(s, Integer.MAX_VALUE - 1);
        if (full == null || full.codePointCount(0, full.length()) <= max) {
            return full;
        }
        int tail = Math.min(40, max / 4);
        int head = max - tail - 1;
        int headEnd = full.offsetByCodePoints(0, head);
        int tailStart = full.offsetByCodePoints(full.length(), -tail);
        return full.substring(0, headEnd) + "…" + full.substring(tailStart);
    }

    /** {@code example.com} -> {@code example[.]com}. */
    static String defang(String domain) {
        return domain == null ? null : domain.replace(".", "[.]");
    }

    /** {@code hxxps://example[.]com} (fara cale: rezultatul nu contine URL-uri complete). */
    static String defangUrl(boolean https, String host) {
        return (https ? "hxxps" : "hxxp") + "://" + defang(host);
    }

    private static final Pattern INLINE_URL = Pattern.compile("(?i)\\bhttps?://[^\\s<>\"']+");
    private static final Pattern INLINE_EMAIL = Pattern.compile("([^\\s<>\"(),;:@\\[\\]]+)@([A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+)");

    /**
     * Pentru texte libere afisate (subiect, data): un URL devine {@code hxxps://domeniu[.]tld} (fara cale),
     * o adresa de e-mail devine {@code a***@domeniu}. Asa rezultatul nu contine URL-uri sau adrese complete.
     */
    static String redact(String text) {
        if (text == null) {
            return null;
        }
        String s = INLINE_URL.matcher(text).replaceAll(m -> {
            EmlUrls.Target t = EmlUrls.parse(m.group());
            return Matcher.quoteReplacement(t == null ? "hxxp://[link]" : defangUrl(t.https(), t.host()));
        });
        return INLINE_EMAIL.matcher(s).replaceAll(m -> Matcher.quoteReplacement(
                new String(Character.toChars(m.group(1).codePointAt(0))) + "***@" + m.group(2).toLowerCase(Locale.ROOT)));
    }

    /** Antetele sunt citite ca ISO-8859-1 (octet = caracter); aici se interpreteaza octetii ca UTF-8 (RFC 6532). */
    static String utf8(String latin1) {
        return latin1 == null ? null
                : new String(latin1.getBytes(StandardCharsets.ISO_8859_1), StandardCharsets.UTF_8);
    }

    static Charset charset(String name, Charset fallback) {
        if (name == null) {
            return fallback;
        }
        String n = name.strip();
        int star = n.indexOf('*'); // RFC 2231: charset*limba
        if (star >= 0) {
            n = n.substring(0, star);
        }
        if (n.length() >= 2 && n.startsWith("\"") && n.endsWith("\"")) {
            n = n.substring(1, n.length() - 1);
        }
        if (n.isEmpty() || n.length() > 40) {
            return fallback;
        }
        try {
            return Charset.forName(n);
        } catch (IllegalArgumentException e) { // nume ilegal sau nesuportat
            return fallback;
        }
    }

    private static final Pattern ENCODED_WORD = Pattern.compile("=\\?([^?\\s]{1,40})\\?([BbQq])\\?([^?\\s]*)\\?=");

    /** RFC 2047: {@code =?UTF-8?B?...?=} si {@code =?UTF-8?Q?...?=}. Spatiul dintre doua cuvinte codate dispare. */
    static String decodeEncodedWords(String s) {
        if (s == null || !s.contains("=?")) {
            return s;
        }
        Matcher m = ENCODED_WORD.matcher(s);
        StringBuilder out = new StringBuilder(s.length());
        int last = 0;
        boolean previousEncoded = false;
        while (m.find()) {
            String gap = s.substring(last, m.start());
            if (!(previousEncoded && gap.isBlank())) {
                out.append(gap);
            }
            String decoded = decodeWord(m.group(1), m.group(2), m.group(3));
            if (decoded == null) {
                out.append(m.group());
                previousEncoded = false;
            } else {
                out.append(decoded);
                previousEncoded = true;
            }
            last = m.end();
        }
        out.append(s, last, s.length());
        return out.toString();
    }

    private static String decodeWord(String charsetName, String encoding, String text) {
        Charset cs = charset(charsetName, StandardCharsets.UTF_8);
        byte[] bytes;
        if (encoding.equalsIgnoreCase("B")) {
            try {
                bytes = Base64.getMimeDecoder().decode(text);
            } catch (IllegalArgumentException e) {
                return null;
            }
        } else {
            ByteArrayOutputStream out = new ByteArrayOutputStream(text.length());
            for (int i = 0; i < text.length(); i++) {
                char c = text.charAt(i);
                if (c == '_') {
                    out.write(' ');
                } else if (c == '=' && i + 2 < text.length() && hex(text.charAt(i + 1)) >= 0
                        && hex(text.charAt(i + 2)) >= 0) {
                    out.write(hex(text.charAt(i + 1)) * 16 + hex(text.charAt(i + 2)));
                    i += 2;
                } else {
                    out.write(c <= 0xFF ? c : '?');
                }
            }
            bytes = out.toByteArray();
        }
        return new String(bytes, cs);
    }

    /** Quoted-printable (RFC 2045), tolerant: secventele invalide raman ca atare. */
    static byte[] decodeQuotedPrintable(byte[] in) {
        ByteArrayOutputStream out = new ByteArrayOutputStream(in.length);
        for (int i = 0; i < in.length; i++) {
            byte b = in[i];
            if (b != '=') {
                out.write(b);
                continue;
            }
            if (i + 1 < in.length && in[i + 1] == '\n') {
                i += 1;
                continue;
            }
            if (i + 2 < in.length && in[i + 1] == '\r' && in[i + 2] == '\n') {
                i += 2;
                continue;
            }
            if (i + 2 < in.length) {
                int hi = hex((char) (in[i + 1] & 0xFF));
                int lo = hex((char) (in[i + 2] & 0xFF));
                if (hi >= 0 && lo >= 0) {
                    out.write(hi * 16 + lo);
                    i += 2;
                    continue;
                }
            }
            out.write(b);
        }
        return out.toByteArray();
    }

    static int hex(char c) {
        if (c >= '0' && c <= '9') {
            return c - '0';
        }
        if (c >= 'a' && c <= 'f') {
            return c - 'a' + 10;
        }
        if (c >= 'A' && c <= 'F') {
            return c - 'A' + 10;
        }
        return -1;
    }

    /** Entitatile HTML uzuale si numerice ({@code &amp; &#46; &#x2e;}). Necunoscutele raman ca atare. */
    static String decodeEntities(String s) {
        if (s == null || s.indexOf('&') < 0) {
            return s;
        }
        StringBuilder out = new StringBuilder(s.length());
        int i = 0;
        while (i < s.length()) {
            char c = s.charAt(i);
            if (c == '&') {
                int semi = s.indexOf(';', i + 1);
                if (semi > i + 1 && semi - i <= 12) {
                    String replacement = entity(s.substring(i + 1, semi));
                    if (replacement != null) {
                        out.append(replacement);
                        i = semi + 1;
                        continue;
                    }
                }
            }
            out.append(c);
            i++;
        }
        return out.toString();
    }

    private static String entity(String name) {
        switch (name.toLowerCase(Locale.ROOT)) {
            case "amp":
                return "&";
            case "lt":
                return "<";
            case "gt":
                return ">";
            case "quot":
                return "\"";
            case "apos":
                return "'";
            case "nbsp":
                return " ";
            default:
                break;
        }
        if (name.length() < 2 || name.charAt(0) != '#') {
            return null;
        }
        try {
            int cp = name.charAt(1) == 'x' || name.charAt(1) == 'X'
                    ? Integer.parseInt(name.substring(2), 16)
                    : Integer.parseInt(name.substring(1), 10);
            return cp > 0 && Character.isValidCodePoint(cp) ? new String(Character.toChars(cp)) : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Forma pentru cautarea expresiilor: fara diacritice (ș/ş -> s, ă -> a), litere mici (Locale.ROOT),
     * spatii comprimate.
     */
    static String normalizeForMatch(String s) {
        String nfd = Normalizer.normalize(s, Normalizer.Form.NFD);
        StringBuilder out = new StringBuilder(nfd.length());
        boolean space = false;
        for (int i = 0; i < nfd.length(); ) {
            int cp = nfd.codePointAt(i);
            i += Character.charCount(cp);
            int type = Character.getType(cp);
            if (type == Character.NON_SPACING_MARK || type == Character.COMBINING_SPACING_MARK
                    || type == Character.ENCLOSING_MARK || type == Character.FORMAT) {
                continue;
            }
            if (Character.isWhitespace(cp) || Character.isSpaceChar(cp) || type == Character.CONTROL) {
                space = out.length() > 0;
                continue;
            }
            if (space) {
                out.append(' ');
                space = false;
            }
            out.appendCodePoint(cp);
        }
        return out.toString().toLowerCase(Locale.ROOT);
    }
}
