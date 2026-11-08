package ro.cyberquest.app.assistant;

import com.cyberquest.engine.analysis.OfficialDetectionRules;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.content.ExplanationService;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Raspunsuri deterministe, fara LLM, din dovezile scanarii si din textele RO/EN ale catalogului.
 * Recunoaste: cel mai periculos dispozitiv, primul pas, ce inseamna un cod, porturile unui IP, un port anume
 * (inclusiv imprimanta/9100) si scorul. Altfel spune ca scanarea nu arata informatia ceruta.
 *
 * <p>Eticheta unui dispozitiv este doar IP-ul. Hostname-ul si vendorul sunt date neincredere si nu sunt
 * repetate in raspunsurile deterministe.
 */
@Component
public class FallbackProvider implements AssistantProvider {

    static final String UNKNOWN_RO = "Scanarea nu arată informații despre asta.";
    static final String UNKNOWN_EN = "The scan does not show information about this.";

    private static final Pattern IPV4 = Pattern.compile("\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b");
    private static final Pattern IPV6 = Pattern.compile("(?i)(?<![\\w:])(?:[0-9a-f]{0,4}:){2,}[0-9a-f]{0,4}(?:%[a-z0-9_.-]+)?(?![\\w:])");
    private static final Pattern PORT = Pattern.compile("\\bport(?:ul|ului|urile|uri|s)?\\s*(\\d{1,5})\\b|\\b(\\d{1,5})\\s*/\\s*(?:tcp|udp)\\b");
    private static final Pattern NUMBER = Pattern.compile("\\b(\\d{1,5})\\b");
    private static final List<String> DANGER = List.of("pericul", "dangerous", "risky", "riskiest", "most at risk",
            "cel mai expus", "most exposed", "vulnerabil", "vulnerable", "worst");
    private static final List<String> FIRST = List.of("primul", "prima ", "mai intai", "ce fac", "ce sa fac",
            "ce trebuie sa fac", "incep", "first", "start", "what should i do", "what do i do");
    private static final List<String> SAFETY = List.of("sigur", "safe", "pericul", "dangerous", "ok ", "risc", "risk");
    private static final List<String> PRINTER = List.of("imprimant", "printer");
    private static final List<String> SCORE = List.of("scor", "score", "nota ");
    private static final List<String> PORT_QUERY = List.of("port", "servici", "service", "deschis", "open", "listening");

    private final ExplanationService explanations;

    public FallbackProvider(ExplanationService explanations) {
        this.explanations = explanations;
    }

    @Override
    public boolean available() {
        return true;
    }

    @Override
    public Answer answer(EvidenceContext ctx, String question, String language) {
        boolean ro = "ro".equals(language);
        String q = normalize(question);

        Set<String> codes = mentionedCodes(question);
        if (!codes.isEmpty()) {
            return codeAnswer(ctx, codes.iterator().next(), ro, language);
        }
        Matcher ipv6 = IPV6.matcher(question);
        Matcher ipv4 = IPV4.matcher(question);
        String requestedIp = ipv6.find() ? ipv6.group() : ipv4.find() ? ipv4.group() : null;
        if (requestedIp != null) {
            if (!containsAny(q, PORT_QUERY)) {
                return unknown(ro);
            }
            return ipAnswer(ctx, requestedIp, mentionedPort(IPV4.matcher(IPV6.matcher(q).replaceAll(" ")).replaceAll(" "), ctx),
                    containsAny(q, SAFETY), ro, language);
        }
        Integer port = mentionedPort(q, ctx);
        boolean printer = containsAny(q, PRINTER);
        if (port != null || printer) {
            return portAnswer(ctx, port == null ? 9100 : port, printer && port == null, containsAny(q, SAFETY), ro, language);
        }
        boolean danger = containsAny(q, DANGER);
        boolean first = containsAny(q, FIRST);
        if (danger || first) {
            if (!ctx.complete() && (danger && ctx.mostDangerousIp() == null || first && ctx.firstFixCode() == null)) {
                return unknown(ro);
            }
            if (!ctx.complete() && (danger || first && Objects.equals(ctx.firstFixCode(), ctx.mostDangerousCode()))
                    && ctx.mostDangerousIp() != null
                    && (ctx.devices().stream().noneMatch(d -> ctx.mostDangerousIp().equals(d.ip()))
                        || findingOn(ctx, ctx.mostDangerousIp(), ctx.mostDangerousCode()) == null)) {
                return unknown(ro);
            }
            if (!ctx.complete() && first && ctx.firstFixCode() != null
                    && ctx.findings().stream().noneMatch(f -> ctx.firstFixCode().equals(f.code()))) {
                return unknown(ro);
            }
            List<String> parts = new ArrayList<>();
            if (danger) {
                parts.add(dangerSentence(ctx, ro, language, !first));
            }
            if (first) {
                parts.add(firstStepSentence(ctx, ro, language));
            }
            return new Answer(String.join(" ", parts), true);
        }
        if (containsAny(q, SCORE)) {
            return new Answer(scoreSentence(ctx, ro), ctx.networkScore() != null);
        }
        return unknown(ro);
    }

    // ---------------------------------------------------------------- intentii

    private String dangerSentence(EvidenceContext ctx, boolean ro, String lang, boolean withExplanation) {
        if (ctx.mostDangerousIp() == null || ctx.mostDangerousCode() == null) {
            return ro ? "Regulile nu au desemnat un dispozitiv cu risc prioritar; pot exista constatări informative."
                    : "The rules did not identify a device with priority risk; informational findings may still exist.";
        }
        EvidenceContext.Finding f = findingOn(ctx, ctx.mostDangerousIp(), ctx.mostDangerousCode());
        var text = explanations.get(ctx.mostDangerousCode(), lang);
        String where = label(ctx, ctx.mostDangerousIp()) + (f != null && f.port() != null ? ", portul " + f.port() : "");
        if (!ro) {
            where = label(ctx, ctx.mostDangerousIp()) + (f != null && f.port() != null ? ", port " + f.port() : "");
        }
        String severity = f == null ? "" : (ro ? ", severitate " : ", severity ") + f.severity();
        String sentence = ro
                ? "Cel mai periculos dispozitiv din scanarea #" + ctx.scanId() + " este " + where + ": "
                        + text.title() + " (" + ctx.mostDangerousCode() + severity + ")."
                : "The most dangerous device in scan #" + ctx.scanId() + " is " + where + ": "
                        + text.title() + " (" + ctx.mostDangerousCode() + severity + ").";
        return withExplanation && !text.explanation().isBlank() ? sentence + " " + text.explanation() : sentence;
    }

    private String firstStepSentence(EvidenceContext ctx, boolean ro, String lang) {
        String code = ctx.firstFixCode();
        if (code == null) {
            return ro ? "Regulile nu au desemnat o problemă de reparat cu prioritate."
                    : "The rules did not identify a problem to fix first.";
        }
        var text = explanations.get(code, lang);
        String step = text.steps().isEmpty() ? text.title() : text.steps().get(0);
        String ip = code.equals(ctx.mostDangerousCode()) ? ctx.mostDangerousIp()
                : ctx.findings().stream().filter(f -> code.equals(f.code())).map(EvidenceContext.Finding::ip)
                        .findFirst().orElse(null);
        return ro ? "Primul pas, pentru " + code + (ip == null ? "" : " pe " + label(ctx, ip)) + ": " + step
                : "First step, for " + code + (ip == null ? "" : " on " + label(ctx, ip)) + ": " + step;
    }

    private Answer codeAnswer(EvidenceContext ctx, String code, boolean ro, String lang) {
        var text = explanations.get(code, lang);
        List<String> where = ctx.findings().stream().filter(f -> code.equals(f.code()))
                .map(f -> f.port() == null ? f.ip() : f.ip() + ":" + f.port()).distinct().toList();
        if (where.isEmpty() && !ctx.complete()) {
            return unknown(ro);
        }
        StringBuilder sb = new StringBuilder(code).append(" (").append(text.title()).append("): ")
                .append(text.explanation());
        if (where.isEmpty()) {
            sb.append(ro ? " Nu apare în scanarea #" : " It does not appear in scan #").append(ctx.scanId()).append('.');
        } else {
            sb.append(ro ? " În scanarea #" : " In scan #").append(ctx.scanId())
                    .append(ro ? " apare pe: " : " it appears on: ").append(String.join(", ", where)).append('.');
            if (!text.steps().isEmpty()) {
                sb.append(ro ? " Primul pas: " : " First step: ").append(text.steps().get(0));
            }
        }
        return new Answer(sb.toString().strip(), true);
    }

    private Answer ipAnswer(EvidenceContext ctx, String ip, Integer port, boolean safety, boolean ro, String lang) {
        EvidenceContext.Device device = ctx.devices().stream().filter(d -> d.ip().equalsIgnoreCase(ip)).findFirst().orElse(null);
        if (device == null) {
            if (!ctx.complete()) {
                return unknown(ro);
            }
            return new Answer(ro ? "Scanarea nu conține dispozitivul " + ip + "." : "The scan does not contain device " + ip + ".", false);
        }
        if (port != null) {
            return portAnswer(ctx, port, false, safety, ro, lang, device.ip());
        }
        String findings = ctx.findings().stream().filter(f -> ip.equals(f.ip()))
                .map(f -> f.code() + " (" + f.severity() + ")").distinct().collect(Collectors.joining(", "));
        if (device.openPorts().isEmpty()) {
            if (!ctx.completeForIp(ip)) {
                return unknown(ro);
            }
            return new Answer(ro ? "Scanarea nu arată porturi deschise pe " + label(ctx, ip) + "."
                    : "The scan shows no open ports on " + label(ctx, ip) + ".", true);
        }
        String ports = device.openPorts().stream().map(p -> p.port() + "/" + p.protocol()
                + serviceLabel(p.service())).collect(Collectors.joining(", "));
        String text = (ro ? "Pe " + label(ctx, ip) + " sunt deschise: " : "Open on " + label(ctx, ip) + ": ") + ports + ".";
        if (!findings.isEmpty()) {
            text += (ro ? " Probleme găsite: " : " Problems found: ") + findings + ".";
        } else if (ctx.complete()) {
            text += ro ? " Regulile nu au găsit probleme pe acest dispozitiv." : " The rules found no problems on this device.";
        }
        return new Answer(text, true);
    }

    private Answer portAnswer(EvidenceContext ctx, int port, boolean printerOnly, boolean safety, boolean ro, String lang) {
        return portAnswer(ctx, port, printerOnly, safety, ro, lang, null);
    }

    private Answer portAnswer(EvidenceContext ctx, int port, boolean printerOnly, boolean safety, boolean ro, String lang,
                              String onlyIp) {
        List<String> hits = new ArrayList<>();
        Set<String> codes = new LinkedHashSet<>();
        for (EvidenceContext.Device d : ctx.devices()) {
            if (onlyIp != null && !onlyIp.equals(d.ip())) {
                continue;
            }
            for (EvidenceContext.Port p : d.openPorts()) {
                if (p.port() == port || (printerOnly && "jetdirect".equals(p.service()))) {
                    hits.add(label(ctx, d.ip()) + " " + p.port() + "/" + p.protocol()
                            + serviceLabel(p.service()));
                    ctx.findings().stream().filter(f -> d.ip().equals(f.ip()) && Objects.equals(f.port(), p.port()))
                            .forEach(f -> codes.add(f.code()));
                }
            }
        }
        if (hits.isEmpty()) {
            if (onlyIp == null ? !ctx.complete() : !ctx.completeForIp(onlyIp)) {
                return unknown(ro);
            }
            String text = printerOnly
                    ? (ro ? "Scanarea nu arată nicio imprimantă cu portul 9100 deschis." : "The scan shows no printer with port 9100 open.")
                    : (ro ? "Scanarea nu arată portul " + port + " deschis" + (onlyIp == null ? " pe niciun dispozitiv." : " pe " + onlyIp + ".")
                            : "The scan does not show port " + port + " open" + (onlyIp == null ? " on any device." : " on " + onlyIp + "."));
            return new Answer(text, true);
        }
        StringBuilder sb = new StringBuilder();
        boolean hasRisk = ctx.findings().stream().anyMatch(f -> codes.contains(f.code()) && f.points() > 0
                && Objects.equals(f.port(), port) && (onlyIp == null || onlyIp.equals(f.ip())));
        if (safety && hasRisk) {
            sb.append(ro ? "Nu este sigur. " : "It is not safe. ");
        } else if (safety) {
            sb.append(ro ? "Scanarea nu poate confirma că dispozitivul este sigur. "
                    : "The scan cannot confirm whether the device is safe. ");
        }
        sb.append(ro ? "Port deschis: " : "Open port: ").append(String.join("; ", hits)).append('.');
        if (codes.isEmpty()) {
            if (ctx.complete()) {
                sb.append(ro ? " Regulile CyberQuest nu au găsit o problemă pe acest port."
                        : " CyberQuest's rules found no problem on this port.");
            }
        } else {
            String code = ctx.findings().stream().filter(f -> codes.contains(f.code()) && f.points() > 0
                            && Objects.equals(f.port(), port) && (onlyIp == null || onlyIp.equals(f.ip())))
                    .map(EvidenceContext.Finding::code).findFirst().orElse(codes.iterator().next());
            var text = explanations.get(code, lang);
            sb.append(' ').append(code).append(": ").append(safety ? firstSentence(text.explanation()) : text.explanation());
            if (!text.steps().isEmpty() && (!safety || hasRisk)) {
                sb.append(ro ? " Primul pas: " : " First step: ").append(text.steps().get(0));
            }
        }
        return new Answer(sb.toString(), true);
    }

    private String scoreSentence(EvidenceContext ctx, boolean ro) {
        if (ctx.networkScore() == null) {
            return ro ? UNKNOWN_RO : UNKNOWN_EN;
        }
        String s = ro ? "Scorul rețelei în scanarea #" + ctx.scanId() + " este " + ctx.networkScore() + " din 100."
                : "The network score in scan #" + ctx.scanId() + " is " + ctx.networkScore() + " out of 100.";
        var prev = ctx.previous();
        if (prev != null && prev.scoreBefore() != null) {
            String trend = switch (String.valueOf(prev.scoreTrend())) {
                case "up" -> ro ? "a crescut" : "went up";
                case "down" -> ro ? "a scăzut" : "went down";
                default -> ro ? "a rămas la fel" : "stayed the same";
            };
            String resolved = prev.complete() ? (ro ? "; probleme rezolvate: " : "; resolved problems: ")
                    + prev.resolved().size() : "";
            s += ro ? " Față de scanarea #" + prev.scanId() + " (" + prev.scoreBefore() + "), scorul " + trend + resolved + "."
                    : " Compared with scan #" + prev.scanId() + " (" + prev.scoreBefore() + "), the score " + trend + resolved + ".";
        }
        return s;
    }

    // ---------------------------------------------------------------- utilitare

    static Answer unknown(boolean ro) {
        return new Answer(ro ? UNKNOWN_RO : UNKNOWN_EN, false);
    }

    /** Codurile din catalog numite in intrebare, ca "SMB_EXPOSED" sau "smb exposed". */
    static Set<String> mentionedCodes(String question) {
        // orice semn (_ ? , . etc.) devine separator: "PRINTER_RAW_EXPOSED?" si "printer raw exposed" se potrivesc
        String q = normalize(question).replaceAll("[^a-z0-9]+", " ");
        Set<String> found = new LinkedHashSet<>();
        for (OfficialDetectionRules rule : OfficialDetectionRules.values()) {
            if ((" " + q + " ").contains(" " + rule.name().toLowerCase(Locale.ROOT).replace('_', ' ') + " ")) {
                found.add(rule.name());
            }
        }
        return found;
    }

    private static Integer mentionedPort(String q, EvidenceContext ctx) {
        Matcher explicit = PORT.matcher(q);
        if (explicit.find()) {
            return Integer.parseInt(explicit.group(1) != null ? explicit.group(1) : explicit.group(2));
        }
        Matcher number = NUMBER.matcher(q);
        while (number.find()) {
            int n = Integer.parseInt(number.group(1));
            if (ctx.ports().contains(n)) {
                return n;
            }
        }
        return null;
    }

    private static EvidenceContext.Finding findingOn(EvidenceContext ctx, String ip, String code) {
        return ctx.findings().stream().filter(f -> ip.equals(f.ip()) && code.equals(f.code())).findFirst().orElse(null);
    }

    private static String label(EvidenceContext ctx, String ip) {
        return ip;
    }

    private static String serviceLabel(String service) {
        return service != null && service.matches("[A-Za-z0-9][A-Za-z0-9._+-]{0,31}") ? " (" + service + ")" : "";
    }

    private static String firstSentence(String text) {
        return text.split("(?<=[.!?])\\s+", 2)[0];
    }

    private static boolean containsAny(String q, List<String> words) {
        String padded = " " + q + " ";
        return words.stream().anyMatch(padded::contains);
    }

    static String normalize(String text) {
        return Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT).replaceAll("[\\p{Cntrl}]", " ").replaceAll("\\s+", " ").strip();
    }
}
