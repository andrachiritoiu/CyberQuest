package ro.cyberquest.engine.eml;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Analiza textuala a URL-urilor. Nu se deschide nimic si nu se face nicio rezolvare DNS:
 * se citeste doar textul linkului.
 */
final class EmlUrls {

    private EmlUrls() {
    }

    /** Lista fixa, mica, de servicii de scurtare cunoscute. */
    static final List<String> SHORTENERS = List.of("bit.ly", "bitly.com", "buff.ly", "cutt.ly", "goo.gl", "is.gd",
            "ow.ly", "rb.gy", "rebrand.ly", "s.id", "shorturl.at", "t.co", "t.ly", "tiny.cc", "tinyurl.com");

    record Target(String host, boolean https) {
    }

    /**
     * Gazda dintr-un URL http/https, ca un browser: fara userinfo ({@code https://banca.test@rau.test/}
     * duce la {@code rau.test}), fara port, cu litere mici. Alte scheme (mailto, javascript, ...) -> null.
     */
    static Target parse(String url) {
        if (url == null) {
            return null;
        }
        StringBuilder sb = new StringBuilder(Math.min(url.length(), 2048));
        for (int i = 0; i < url.length() && sb.length() < 2048; i++) {
            char c = url.charAt(i);
            // browserele elimina spatiile, tab-urile si liniile noi din URL
            if (!Character.isWhitespace(c) && !Character.isISOControl(c) && Character.getType(c) != Character.FORMAT) {
                sb.append(c);
            }
        }
        String u = sb.toString();
        boolean https;
        int start;
        if (u.regionMatches(true, 0, "https://", 0, 8)) {
            https = true;
            start = 8;
        } else if (u.regionMatches(true, 0, "http://", 0, 7)) {
            https = false;
            start = 7;
        } else {
            return null;
        }
        int end = start;
        while (end < u.length() && "/?#\\".indexOf(u.charAt(end)) < 0) {
            end++;
        }
        String authority = u.substring(start, end);
        int at = authority.lastIndexOf('@');
        if (at >= 0) {
            authority = authority.substring(at + 1);
        }
        String host;
        if (authority.startsWith("[")) {
            int close = authority.indexOf(']');
            host = close < 0 ? authority : authority.substring(0, close + 1);
        } else {
            int colon = authority.indexOf(':');
            host = colon < 0 ? authority : authority.substring(0, colon);
        }
        host = percentDecodeAscii(host).toLowerCase(Locale.ROOT);
        while (host.endsWith(".")) {
            host = host.substring(0, host.length() - 1);
        }
        host = EmlText.clean(host, EmlAnalyzer.MAX_FIELD_LENGTH);
        return host == null ? null : new Target(host, https);
    }

    private static String percentDecodeAscii(String s) {
        if (s.indexOf('%') < 0) {
            return s;
        }
        StringBuilder out = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '%' && i + 2 < s.length() && EmlText.hex(s.charAt(i + 1)) >= 0 && EmlText.hex(s.charAt(i + 2)) >= 0) {
                int v = EmlText.hex(s.charAt(i + 1)) * 16 + EmlText.hex(s.charAt(i + 2));
                if (v >= 0x21 && v < 0x7F) {
                    out.append((char) v);
                    i += 2;
                    continue;
                }
            }
            out.append(c);
        }
        return out.toString();
    }

    /**
     * IP in loc de nume: IPv6 intre paranteze sau toate etichetele numerice (zecimal sau 0x...), inclusiv
     * formele pe care browserele le accepta ({@code http://3232235777/}). Un domeniu real nu are TLD numeric.
     */
    static boolean isIpHost(String host) {
        if (host.startsWith("[")) {
            return true;
        }
        String[] labels = host.split("\\.", -1);
        if (labels.length > 4) {
            return false;
        }
        for (String label : labels) {
            if (label.isEmpty() || !(label.matches("[0-9]{1,12}") || label.matches("0[xX][0-9a-fA-F]{0,10}"))) {
                return false;
            }
        }
        return true;
    }

    static boolean isShortener(String host) {
        for (String s : SHORTENERS) {
            if (host.equals(s) || host.endsWith("." + s)) {
                return true;
            }
        }
        return false;
    }

    /** Acelasi domeniu sau unul este subdomeniu al celuilalt (mail.example.com ~ example.com). */
    static boolean related(String a, String b) {
        return a.equals(b) || a.endsWith("." + b) || b.endsWith("." + a);
    }

    private static final Pattern DOMAIN = Pattern.compile(
            "(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,24}");
    private static final String TRIM = "()[]<>{}\"'«»“”„,;:!?.";

    /**
     * Domeniul pe care il "arata" textul unui link (ex. "www.banca.test" sau "https://banca.test/login").
     * Text obisnuit ("Click aici") -> null. Adresele de e-mail se ignora.
     */
    static String displayDomain(String text) {
        String cleaned = EmlText.clean(text, EmlAnalyzer.MAX_FIELD_LENGTH);
        if (cleaned == null) {
            return null;
        }
        for (String raw : cleaned.toLowerCase(Locale.ROOT).split(" ")) {
            String token = trim(raw);
            if (token.isEmpty() || token.indexOf('@') >= 0) {
                continue;
            }
            if (token.startsWith("http://") || token.startsWith("https://")) {
                Target t = parse(token);
                if (t != null) {
                    return t.host();
                }
                continue;
            }
            int cut = token.length();
            for (char c : new char[]{'/', '?', '#', ':'}) {
                int idx = token.indexOf(c);
                if (idx >= 0 && idx < cut) {
                    cut = idx;
                }
            }
            String host = token.substring(0, cut);
            if (host.length() <= 253 && DOMAIN.matcher(host).matches()) {
                return host;
            }
        }
        return null;
    }

    private static String trim(String token) {
        int start = 0;
        int end = token.length();
        while (start < end && TRIM.indexOf(token.charAt(start)) >= 0) {
            start++;
        }
        while (end > start && TRIM.indexOf(token.charAt(end - 1)) >= 0) {
            end--;
        }
        return token.substring(start, end);
    }
}
