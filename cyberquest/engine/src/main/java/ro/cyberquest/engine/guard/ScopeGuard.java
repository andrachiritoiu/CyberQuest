package ro.cyberquest.engine.guard;

import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Guardrail pentru scanarea live. Logica pura: fara retea, fara DNS, fara Spring.
 *
 * <p>Verificarile se fac in ordine, iar primul refuz castiga:
 * <ol>
 *   <li>sintaxa IPv4 / CIDR, doar IP literal (fara nume de gazda) - INVALID_TARGET, IPV6_NOT_SUPPORTED</li>
 *   <li>adrese rezervate (loopback, link-local, multicast...) - RESERVED_IP; non-RFC1918 - PUBLIC_IP</li>
 *   <li>prefix cel putin /24 - TOO_LARGE</li>
 *   <li>in subreteaua activa si in allowlist - OUT_OF_SCOPE</li>
 *   <li>SSID-ul activ este exact "RSH-" + numele echipei (din NetworkContext) - NOT_TEAM_HOTSPOT</li>
 *   <li>confirmare explicita - CONFIRM_REQUIRED</li>
 * </ol>
 */
public final class ScopeGuard {

    /** Cel mai mare interval permis: un /24 (256 de adrese). */
    public static final int MIN_PREFIX = 24;

    /** Prefixul SSID-ului hotspot-ului echipei. */
    public static final String HOTSPOT_PREFIX = "RSH-";
    /** Numele implicit al echipei (cyberquest.team-name in app; --team in CLI). */
    public static final String DEFAULT_TEAM_NAME = "devspark";

    private static final Pattern OCTET = Pattern.compile("^(0|[1-9]\\d{0,2})$");
    private static final Pattern PREFIX = Pattern.compile("^(0|[1-9]\\d?)$");

    private static final Cidr[] PRIVATE = {
            Cidr.of(ip(10, 0, 0, 0), 8),
            Cidr.of(ip(172, 16, 0, 0), 12),
            Cidr.of(ip(192, 168, 0, 0), 16),
    };

    private static final Cidr[] RESERVED = {
            Cidr.of(ip(0, 0, 0, 0), 8),        // "aceasta retea"
            Cidr.of(ip(127, 0, 0, 0), 8),      // loopback
            Cidr.of(ip(169, 254, 0, 0), 16),   // link-local
            Cidr.of(ip(224, 0, 0, 0), 4),      // multicast
            Cidr.of(ip(240, 0, 0, 0), 4),      // rezervat + broadcast 255.255.255.255
    };

    private ScopeGuard() {
    }

    /** SSID-ul asteptat: "RSH-" + numele echipei, sau null daca numele lipseste. */
    public static String expectedSsid(String teamName) {
        return teamName == null || teamName.isBlank() ? null : HOTSPOT_PREFIX + teamName;
    }

    /**
     * Potrivire exacta, sensibila la litere si fara trim: "RSH-devspark" da; "RSH-devspark2", "rsh-devspark",
     * " RSH-devspark", "RSH-12", "devspark", "RSH-", gol sau null nu.
     */
    public static boolean isTeamHotspot(String ssid, String teamName) {
        String expected = expectedSsid(teamName);
        return expected != null && expected.equals(ssid);
    }

    public static GuardDecision check(String target, NetworkContext ctx, boolean confirm) {
        if (ctx == null) {
            ctx = new NetworkContext(null, null, null, null);
        }

        // 1. Sintaxa
        String raw = target == null ? "" : target.trim();
        if (raw.isEmpty()) {
            return GuardDecision.deny(GuardCode.INVALID_TARGET,
                    "Nu ai introdus nicio țintă. Scrie o adresă IP sau o rețea, de exemplu 192.168.1.0/24.",
                    "No target given. Enter an IP address or a network, for example 192.168.1.0/24.");
        }
        if (raw.indexOf(':') >= 0) {
            return GuardDecision.deny(GuardCode.IPV6_NOT_SUPPORTED,
                    "Adresele IPv6 nu sunt acceptate. Folosește o adresă IPv4 din rețeaua ta.",
                    "IPv6 addresses are not supported. Use an IPv4 address from your network.");
        }
        Optional<Cidr> parsed = Cidr.parse(raw);
        if (parsed.isEmpty()) {
            return GuardDecision.deny(GuardCode.INVALID_TARGET,
                    "„" + safe(raw) + "” nu este o adresă IPv4 validă. Acceptăm doar adrese IP (de ex. 192.168.1.5) "
                            + "sau rețele (de ex. 192.168.1.0/24), nu nume de site-uri.",
                    "\"" + safe(raw) + "\" is not a valid IPv4 address. Only IP addresses (e.g. 192.168.1.5) "
                            + "or networks (e.g. 192.168.1.0/24) are accepted, not host names.");
        }
        Cidr t = parsed.get();

        // 2. Adrese rezervate si publice
        for (Cidr r : RESERVED) {
            if (r.overlaps(t)) {
                return GuardDecision.deny(GuardCode.RESERVED_IP,
                        t + " este o adresă rezervată (loopback, link-local sau multicast) și nu poate fi scanată.",
                        t + " is a reserved address (loopback, link-local or multicast) and cannot be scanned.");
            }
        }
        boolean isPrivate = false;
        for (Cidr p : PRIVATE) {
            if (p.contains(t)) {
                isPrivate = true;
                break;
            }
        }
        if (!isPrivate) {
            return GuardDecision.deny(GuardCode.PUBLIC_IP,
                    t + " nu este o adresă din rețeaua de acasă (privată). Scanăm doar rețele private pe care le deții.",
                    t + " is not a private (home) network address. Only private networks you own can be scanned.");
        }

        // 3. Dimensiunea
        if (t.prefix() < MIN_PREFIX) {
            return GuardDecision.deny(GuardCode.TOO_LARGE,
                    t + " este prea mare. Poți scana cel mult o rețea /24 (256 de adrese).",
                    t + " is too large. At most a /24 network (256 addresses) can be scanned.");
        }

        // 4. In scop: subreteaua activa si allowlist
        Optional<Cidr> active = Cidr.parse(ctx.activeSubnet() == null ? "" : ctx.activeSubnet().trim());
        if (active.isEmpty()) {
            return GuardDecision.deny(GuardCode.OUT_OF_SCOPE,
                    "Nu putem afla rețeaua la care ești conectat, deci nu putem verifica ținta. Scanarea este oprită.",
                    "The active network could not be detected, so the target cannot be verified. Scan blocked.");
        }
        if (!active.get().contains(t)) {
            return GuardDecision.deny(GuardCode.OUT_OF_SCOPE,
                    t + " nu face parte din rețeaua la care ești conectat (" + active.get() + ").",
                    t + " is not part of the network you are connected to (" + active.get() + ").");
        }
        if (!ctx.allowlist().isEmpty()) {
            boolean allowed = false;
            for (String entry : ctx.allowlist()) {
                Optional<Cidr> a = Cidr.parse(entry == null ? "" : entry.trim());
                if (a.isPresent() && a.get().contains(t)) {
                    allowed = true;
                    break;
                }
            }
            if (!allowed) {
                return GuardDecision.deny(GuardCode.OUT_OF_SCOPE,
                        t + " nu este în lista de rețele permise.",
                        t + " is not in the list of allowed networks.");
            }
        }

        // 5. Hotspot-ul echipei
        String expected = expectedSsid(ctx.teamName());
        if (expected == null) {
            return GuardDecision.deny(GuardCode.NOT_TEAM_HOTSPOT,
                    "Numele echipei nu este configurat, deci hotspot-ul echipei nu poate fi verificat. Scanarea este oprită.",
                    "The team name is not configured, so the team hotspot cannot be verified. Scan blocked.");
        }
        if (!isTeamHotspot(ctx.ssid(), ctx.teamName())) {
            String ssid = ctx.ssid() == null || ctx.ssid().isEmpty() ? "necunoscută" : safe(ctx.ssid());
            String ssidEn = ctx.ssid() == null || ctx.ssid().isEmpty() ? "unknown" : safe(ctx.ssid());
            String exp = safe(expected);
            return GuardDecision.deny(GuardCode.NOT_TEAM_HOTSPOT,
                    "Rețeaua activă („" + ssid + "”) nu este hotspot-ul echipei („" + exp + "”). Scanarea este oprită.",
                    "The active network (\"" + ssidEn + "\") is not the team hotspot (\"" + exp + "\"). Scan blocked.");
        }

        // 6. Confirmare
        if (!confirm) {
            return GuardDecision.deny(GuardCode.CONFIRM_REQUIRED,
                    "Confirmă că rețeaua " + t + " îți aparține și că ai voie să o scanezi.",
                    "Confirm that network " + t + " belongs to you and that you are allowed to scan it.");
        }

        return GuardDecision.allow(t.toString());
    }

    /** Taie textul nesigur din mesaje: fara caractere de control, maxim 64 de caractere. */
    private static String safe(String s) {
        String clean = s.replaceAll("\\p{Cntrl}", "");
        return clean.length() > 64 ? clean.substring(0, 64) + "…" : clean;
    }

    private static long ip(int a, int b, int c, int d) {
        return ((long) a << 24) | ((long) b << 16) | ((long) c << 8) | d;
    }

    /** Retea IPv4: adresa de retea normalizata (bitii de gazda pusi pe 0) + prefix. */
    record Cidr(long network, int prefix) {

        static Cidr of(long address, int prefix) {
            return new Cidr(address & mask(prefix), prefix);
        }

        static long mask(int prefix) {
            return prefix == 0 ? 0L : (0xFFFFFFFFL << (32 - prefix)) & 0xFFFFFFFFL;
        }

        long first() {
            return network;
        }

        long last() {
            return network | (~mask(prefix) & 0xFFFFFFFFL);
        }

        boolean contains(Cidr other) {
            return other.first() >= first() && other.last() <= last();
        }

        boolean overlaps(Cidr other) {
            return other.first() <= last() && other.last() >= first();
        }

        /**
         * Accepta doar "a.b.c.d" sau "a.b.c.d/n" cu cifre zecimale stricte.
         * Fara zerouri in fata (010 ar putea fi interpretat octal de alte unelte), fara DNS.
         */
        static Optional<Cidr> parse(String s) {
            if (s == null || s.isEmpty() || s.length() > 18) {
                return Optional.empty();
            }
            String addr = s;
            int prefix = 32;
            int slash = s.indexOf('/');
            if (slash >= 0) {
                addr = s.substring(0, slash);
                String p = s.substring(slash + 1);
                if (!PREFIX.matcher(p).matches()) {
                    return Optional.empty();
                }
                prefix = Integer.parseInt(p);
                if (prefix > 32) {
                    return Optional.empty();
                }
            }
            String[] parts = addr.split("\\.", -1);
            if (parts.length != 4) {
                return Optional.empty();
            }
            long value = 0;
            for (String part : parts) {
                if (!OCTET.matcher(part).matches()) {
                    return Optional.empty();
                }
                int octet = Integer.parseInt(part);
                if (octet > 255) {
                    return Optional.empty();
                }
                value = (value << 8) | octet;
            }
            return Optional.of(Cidr.of(value, prefix));
        }

        @Override
        public String toString() {
            return String.format(Locale.ROOT, "%d.%d.%d.%d/%d",
                    (network >> 24) & 0xFF, (network >> 16) & 0xFF, (network >> 8) & 0xFF, network & 0xFF, prefix);
        }
    }
}
