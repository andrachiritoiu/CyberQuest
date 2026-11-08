package ro.cyberquest.engine.eml;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Prima adresa dintr-un antet From / Reply-To / Return-Path, citita din textul NEdecodat
 * (un nume afisat codat RFC 2047 nu poate "injecta" o adresa). Se pastreaza doar domeniul si o masca.
 */
final class EmlAddresses {

    private static final Pattern BARE = Pattern.compile("[^\\s<>\"(),;:\\[\\]]+@[^\\s<>\"(),;:]+");

    private EmlAddresses() {
    }

    static EmlAddress parse(String value) {
        if (value == null) {
            return null;
        }
        String spec = angle(value);
        if (spec == null) {
            Matcher m = BARE.matcher(withoutQuotedAndComments(value));
            spec = m.find() ? m.group() : null;
        }
        if (spec == null) {
            return null;
        }
        spec = spec.strip();
        if (spec.regionMatches(true, 0, "mailto:", 0, 7)) {
            spec = spec.substring(7);
        }
        int at = spec.lastIndexOf('@');
        if (at <= 0 || at == spec.length() - 1) {
            return null; // ex. Return-Path: <> (mesaj de retur)
        }
        String domain = spec.substring(at + 1).strip().toLowerCase(Locale.ROOT);
        while (domain.endsWith(".")) {
            domain = domain.substring(0, domain.length() - 1);
        }
        domain = EmlText.clean(domain, EmlAnalyzer.MAX_FIELD_LENGTH);
        if (domain == null) {
            return null;
        }
        String local = EmlText.clean(spec.substring(0, at).replace("\"", ""), EmlAnalyzer.MAX_FIELD_LENGTH);
        String first = local == null ? "" : new String(Character.toChars(local.codePointAt(0)));
        return new EmlAddress(first + "***@" + domain, domain);
    }

    /** Continutul primei perechi {@code <...>} din afara ghilimelelor si a comentariilor. */
    private static String angle(String v) {
        boolean quoted = false;
        int depth = 0;
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (c == '\\' && quoted) {
                i++;
            } else if (c == '"' && depth == 0) {
                quoted = !quoted;
            } else if (!quoted && c == '(') {
                depth++;
            } else if (!quoted && c == ')' && depth > 0) {
                depth--;
            } else if (!quoted && depth == 0 && c == '<') {
                int close = v.indexOf('>', i + 1);
                return close < 0 ? null : v.substring(i + 1, close);
            }
        }
        return null;
    }

    private static String withoutQuotedAndComments(String v) {
        StringBuilder out = new StringBuilder(v.length());
        boolean quoted = false;
        int depth = 0;
        for (int i = 0; i < v.length(); i++) {
            char c = v.charAt(i);
            if (c == '\\' && quoted) {
                i++;
            } else if (c == '"' && depth == 0) {
                quoted = !quoted;
                out.append(' ');
            } else if (!quoted && c == '(') {
                depth++;
            } else if (!quoted && c == ')' && depth > 0) {
                depth--;
            } else if (!quoted && depth == 0) {
                out.append(c);
            }
        }
        return out.toString();
    }
}
