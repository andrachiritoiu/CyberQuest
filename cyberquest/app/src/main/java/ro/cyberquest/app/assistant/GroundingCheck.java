package ro.cyberquest.app.assistant;

import java.util.Locale;
import java.util.Set;
import java.text.BreakIterator;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Verificare simpla dupa raspunsul LLM: IP-urile, porturile si codurile de finding mentionate trebuie sa apara
 * in dovezi; CVE-urile si numerele de telefon nu exista niciodata in dovezi, deci resping raspunsul.
 * Un raspuns respins este inlocuit de apelant cu raspunsul din reguli interne.
 */
final class GroundingCheck {

    private static final Pattern IPV4 = Pattern.compile("\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b");
    private static final Pattern IPV6 = Pattern.compile("(?i)(?<![\\w:])(?:[0-9a-f]{0,4}:){2,}[0-9a-f]{0,4}(?![\\w:])");
    /** "portul 9100", "port 22", "ports 80", "9100/tcp", "ip:9100". */
    private static final Pattern PORT = Pattern.compile(
            "(?iu)\\bport(?:ul|ului|urile|uri|s)?\\s*[:#]?\\s*(?:nr\\.?|number|numarul|numărul)?\\s*(\\d{1,5})\\b"
            + "|\\b(\\d{1,5})\\s*/\\s*(?:tcp|udp)\\b"
            + "|\\b(?:\\d{1,3}\\.){3}\\d{1,3}:(\\d{1,5})\\b"
            + "|\\b(?:tcp|udp)\\s*[:/]?\\s*(\\d{1,5})\\b"
            + "|\\b(\\d{1,5})\\s+(?:is open|este deschis)\\b");
    private static final Pattern PORT_LIST = Pattern.compile("(?iu)\\bport(?:ul|ului|urile|uri|s)?\\s*[:#]?\\s*(?:nr\\.?|number|numarul|numărul)?\\s*\\d{1,5}(?:\\s*(?:,|/|;|and|or|și|si|sau|to|până la|[-–])\\s*\\d{1,5})+");
    private static final Pattern NUMBER = Pattern.compile("\\d+");
    private static final Pattern CODE = Pattern.compile("(?i)\\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\\b");
    private static final Pattern MAC = Pattern.compile("(?i)\\b[0-9a-f]{2}(?:[:-][0-9a-f]{2}){5}\\b");
    private static final Pattern CVE = Pattern.compile("(?i)\\bCVE-\\d{4}-\\d{3,}\\b");
    /** 7+ cifre (eventual cu spatii, puncte, cratime) sau prefix +NN: tratate ca numar de telefon. */
    private static final Pattern PHONE = Pattern.compile("(?:\\+\\d{2,3}[\\s.-]?)?\\d(?:[\\s.-]?\\d){6,}");

    private GroundingCheck() {
    }

    static boolean grounded(String answer, EvidenceContext context) {
        if (answer == null || answer.isBlank() || answer.length() > 2400
                || answer.codePoints().anyMatch(c -> Character.isISOControl(c) && c != '\n' && c != '\t')) {
            return false;
        }
        BreakIterator sentences = BreakIterator.getSentenceInstance(Locale.ENGLISH);
        sentences.setText(answer);
        int count = 0;
        for (int end = sentences.first(); (end = sentences.next()) != BreakIterator.DONE;) {
            if (++count > 4) return false;
        }
        if (CVE.matcher(answer).find() || MAC.matcher(answer).find()) {
            return false;
        }
        String withoutIps = IPV4.matcher(answer).replaceAll(" ");
        if (PHONE.matcher(withoutIps).find()) {
            return false;
        }
        Matcher ip = IPV4.matcher(answer);
        while (ip.find()) {
            if (!context.ips().contains(ip.group())) {
                return false;
            }
        }
        Matcher ipv6 = IPV6.matcher(answer);
        while (ipv6.find()) {
            if (!context.ips().contains(ipv6.group())) return false;
        }
        Matcher port = PORT.matcher(answer);
        while (port.find()) {
            for (int group = 1; group <= port.groupCount(); group++) {
                if (port.group(group) != null && !context.ports().contains(Integer.parseInt(port.group(group)))) {
                    return false;
                }
            }
        }
        Matcher list = PORT_LIST.matcher(answer);
        while (list.find()) {
            Matcher number = NUMBER.matcher(list.group());
            while (number.find()) {
                if (!context.ports().contains(Integer.parseInt(number.group()))) return false;
            }
        }
        Matcher code = CODE.matcher(answer);
        while (code.find()) {
            String c = code.group().toUpperCase(Locale.ROOT);
            if (!context.codes().contains(c)) {
                return false;
            }
        }
        return true;
    }
}
