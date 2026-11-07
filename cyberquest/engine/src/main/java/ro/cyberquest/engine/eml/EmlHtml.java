package ro.cyberquest.engine.eml;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Parser manual, tolerant la HTML stricat. HTML-ul nu este interpretat si nu este returnat:
 * se extrag doar ancorele (href + text afisat) si textul vizibil pentru cautarea expresiilor.
 * Toate cautarile sunt marginite, deci un fisier ostil nu poate produce timp patratic.
 */
final class EmlHtml {

    private static final int MAX_TAG_LENGTH = 8192;
    private static final int MAX_ANCHOR_TEXT = 4000;

    private EmlHtml() {
    }

    record Anchor(String href, String text) {
    }

    private record Tag(Map<String, String> attributes, int end) {
    }

    static List<Anchor> anchors(String html, int max) {
        List<Anchor> out = new ArrayList<>();
        int n = html.length();
        int i = 0;
        while (i < n && out.size() < max) {
            int lt = html.indexOf('<', i);
            if (lt < 0) {
                break;
            }
            int skip = skipNonContent(html, lt);
            if (skip > lt) {
                i = skip; // ancorele din comentarii, script sau style nu sunt afisate
                continue;
            }
            if (!isTagStart(html, lt, "a")) {
                i = lt + 1;
                continue;
            }
            Tag tag = parseTag(html, lt);
            if (tag == null) {
                i = lt + 1;
                continue;
            }
            int textEnd = anchorTextEnd(html, tag.end());
            String href = tag.attributes().get("href");
            if (href != null) {
                out.add(new Anchor(href, visibleText(html.substring(tag.end(), textEnd))));
            }
            i = Math.max(textEnd, tag.end());
        }
        return out;
    }

    /** Textul fara etichete; continutul din script, style si comentarii se sare. */
    static String visibleText(String html) {
        StringBuilder out = new StringBuilder(html.length());
        int n = html.length();
        int i = 0;
        while (i < n) {
            char c = html.charAt(i);
            if (c != '<') {
                out.append(c);
                i++;
                continue;
            }
            int next = skipNonContent(html, i);
            if (next == i) {
                int gt = html.indexOf('>', i + 1);
                next = gt < 0 ? n : gt + 1;
            }
            out.append(' ');
            i = next;
        }
        return EmlText.decodeEntities(out.toString());
    }

    /** Pentru un comentariu, script sau style care incepe la {@code lt}: pozitia de dupa el; altfel {@code lt}. */
    private static int skipNonContent(String html, int lt) {
        int n = html.length();
        if (html.startsWith("<!--", lt)) {
            int e = html.indexOf("-->", lt + 4);
            return e < 0 ? n : e + 3;
        }
        for (String name : new String[]{"script", "style"}) {
            if (isTagStart(html, lt, name)) {
                int e = indexOfIgnoreCase(html, "</" + name, lt + 1);
                int gt = e < 0 ? -1 : html.indexOf('>', e);
                return gt < 0 ? n : gt + 1;
            }
        }
        return lt;
    }

    private static boolean isTagStart(String html, int lt, String name) {
        int after = lt + 1 + name.length();
        if (after > html.length() || !html.regionMatches(true, lt + 1, name, 0, name.length())) {
            return false;
        }
        if (after == html.length()) {
            return true;
        }
        char c = html.charAt(after);
        return Character.isWhitespace(c) || c == '>' || c == '/';
    }

    private static int anchorTextEnd(String html, int from) {
        int limit = Math.min(html.length(), from + MAX_ANCHOR_TEXT);
        for (int i = from; i < limit; i++) {
            if (html.charAt(i) == '<' && (html.regionMatches(true, i + 1, "/a", 0, 2) || isTagStart(html, i, "a"))) {
                return i;
            }
        }
        return limit;
    }

    private static Tag parseTag(String html, int lt) {
        int n = Math.min(html.length(), lt + MAX_TAG_LENGTH);
        int i = lt + 1;
        while (i < n && !Character.isWhitespace(html.charAt(i)) && html.charAt(i) != '>' && html.charAt(i) != '/') {
            i++;
        }
        Map<String, String> attributes = new LinkedHashMap<>();
        while (i < n) {
            char c = html.charAt(i);
            if (c == '>') {
                return new Tag(attributes, i + 1);
            }
            if (Character.isWhitespace(c) || c == '/') {
                i++;
                continue;
            }
            int nameStart = i;
            while (i < n) {
                char d = html.charAt(i);
                if (Character.isWhitespace(d) || d == '=' || d == '>' || d == '/') {
                    break;
                }
                i++;
            }
            if (i == nameStart) {
                i++;
                continue;
            }
            String name = html.substring(nameStart, i).toLowerCase(Locale.ROOT);
            while (i < n && Character.isWhitespace(html.charAt(i))) {
                i++;
            }
            String value = "";
            if (i < n && html.charAt(i) == '=') {
                i++;
                while (i < n && Character.isWhitespace(html.charAt(i))) {
                    i++;
                }
                if (i < n && (html.charAt(i) == '"' || html.charAt(i) == '\'')) {
                    char quote = html.charAt(i);
                    int close = html.indexOf(quote, i + 1);
                    if (close < 0 || close >= n) {
                        return null; // ghilimele neinchise: eticheta stricata, se sare
                    }
                    value = html.substring(i + 1, close);
                    i = close + 1;
                } else {
                    int valueStart = i;
                    while (i < n && !Character.isWhitespace(html.charAt(i)) && html.charAt(i) != '>') {
                        i++;
                    }
                    value = html.substring(valueStart, i);
                }
            }
            if (attributes.size() < 64) {
                attributes.putIfAbsent(name, value);
            }
        }
        return null;
    }

    private static int indexOfIgnoreCase(String s, String needle, int from) {
        for (int i = from; i + needle.length() <= s.length(); i++) {
            if (s.charAt(i) == needle.charAt(0) && s.regionMatches(true, i, needle, 0, needle.length())) {
                return i;
            }
        }
        return -1;
    }
}
