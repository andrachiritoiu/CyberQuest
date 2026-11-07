package com.cyberquest.engine.export;

import java.util.Comparator;
import java.util.Locale;

/**
 * Ordinea numerica a adreselor IP, identica pe orice sistem si in orice limba.
 *
 * <p>192.168.1.2 &lt; 192.168.1.10 (numeric, nu alfabetic). IPv4 inaintea IPv6; IPv6 comparat ca text
 * cu litere mici (Locale.ROOT); valori invalide dupa ele; null la final.
 *
 * <p>Sortarea standard pentru exporturi (CSV, raport): fisier, IP numeric, port, cod, de exemplu:
 * <pre>
 * Comparator.comparing(Row::file)
 *           .thenComparing(Row::ip, IpOrder.COMPARATOR)
 *           .thenComparing(Row::port, Comparator.nullsFirst(Comparator.naturalOrder()))
 *           .thenComparing(Row::code)
 * </pre>
 * String.compareTo compara coduri UTF-16, deci nu depinde de limba sistemului. Nu folositi Collator.
 */
public final class IpOrder {

    public static final Comparator<String> COMPARATOR = IpOrder::compare;

    private IpOrder() {
    }

    public static int compare(String a, String b) {
        if (a == null || b == null) {
            return a == null ? (b == null ? 0 : 1) : -1;
        }
        int ra = rank(a);
        int rb = rank(b);
        if (ra != rb) {
            return Integer.compare(ra, rb);
        }
        if (ra == 0) {
            return Long.compare(ipv4(a), ipv4(b));
        }
        return a.toLowerCase(Locale.ROOT).compareTo(b.toLowerCase(Locale.ROOT));
    }

    /** 0 = IPv4, 1 = IPv6 (contine ':'), 2 = altceva. */
    private static int rank(String ip) {
        if (ipv4(ip) >= 0) {
            return 0;
        }
        return ip.indexOf(':') >= 0 ? 1 : 2;
    }

    /** Valoarea numerica a unui IPv4 zecimal, sau -1 daca textul nu e IPv4. */
    static long ipv4(String ip) {
        String[] parts = ip.trim().split("\\.", -1);
        if (parts.length != 4) {
            return -1;
        }
        long value = 0;
        for (String p : parts) {
            if (p.isEmpty() || p.length() > 3) {
                return -1;
            }
            for (int i = 0; i < p.length(); i++) {
                char c = p.charAt(i);
                if (c < '0' || c > '9') {
                    return -1;
                }
            }
            int octet = Integer.parseInt(p);
            if (octet > 255) {
                return -1;
            }
            value = (value << 8) | octet;
        }
        return value;
    }
}
