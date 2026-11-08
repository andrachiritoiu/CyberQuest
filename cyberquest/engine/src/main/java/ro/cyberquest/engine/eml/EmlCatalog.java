package ro.cyberquest.engine.eml;

import java.util.List;
import java.util.Map;
import java.util.Set;

/** Textele fixe: indiciile (cod, putere, explicatie RO/EN), limitarile si listele mici de expresii/extensii. */
final class EmlCatalog {

    private EmlCatalog() {
    }

    private record ClueText(EmlStrength strength, String ro, String en) {
    }

    private static final Map<String, ClueText> CLUES = Map.ofEntries(
            Map.entry("FROM_REPLYTO_MISMATCH", new ClueText(EmlStrength.MEDIUM,
                    "Răspunsurile la acest mesaj ar ajunge la alt domeniu decât cel al expeditorului. "
                            + "Atacatorii folosesc asta ca să primească ei răspunsul.",
                    "Replies to this message would go to a different domain than the sender's. "
                            + "Attackers use this to receive the replies themselves.")),
            Map.entry("FROM_RETURNPATH_MISMATCH", new ClueText(EmlStrength.LOW,
                    "Adresa tehnică de retur (Return-Path) are alt domeniu decât expeditorul afișat. "
                            + "Se întâmplă și la serviciile legitime de newsletter, dar poate indica un expeditor falsificat.",
                    "The technical return address (Return-Path) has a different domain than the displayed sender. "
                            + "Legitimate newsletter services do this too, but it can indicate a forged sender.")),
            Map.entry("SPF_FAIL", new ClueText(EmlStrength.MEDIUM,
                    "Serverul care a primit mesajul a raportat că verificarea SPF a eșuat: mesajul a fost trimis "
                            + "de pe un server pe care domeniul expeditorului nu îl autorizează.",
                    "The receiving server reported that the SPF check failed: the message was sent from a server "
                            + "that the sender's domain does not authorize.")),
            Map.entry("DKIM_FAIL", new ClueText(EmlStrength.MEDIUM,
                    "Serverul care a primit mesajul a raportat că semnătura DKIM nu este validă: mesajul poate fi "
                            + "modificat pe drum sau nu vine de la domeniul declarat.",
                    "The receiving server reported that the DKIM signature is not valid: the message may have been "
                            + "altered in transit or may not come from the stated domain.")),
            Map.entry("DMARC_FAIL", new ClueText(EmlStrength.HIGH,
                    "Serverul care a primit mesajul a raportat că verificarea DMARC a eșuat: domeniul din „From” "
                            + "nu este confirmat nici de SPF, nici de DKIM. Este un semn puternic de expeditor falsificat.",
                    "The receiving server reported that the DMARC check failed: the \"From\" domain is confirmed "
                            + "by neither SPF nor DKIM. This is a strong sign of a forged sender.")),
            Map.entry("LINK_DISPLAY_MISMATCH", new ClueText(EmlStrength.HIGH,
                    "Textul linkului arată un domeniu, dar linkul duce la alt domeniu. "
                            + "Este o tehnică frecventă de phishing.",
                    "The link text shows one domain, but the link leads to a different domain. "
                            + "This is a common phishing technique.")),
            Map.entry("LINK_IP_ADDRESS", new ClueText(EmlStrength.HIGH,
                    "Linkul duce direct la o adresă IP, nu la un nume de domeniu. Site-urile legitime fac rar asta.",
                    "The link leads directly to an IP address instead of a domain name. "
                            + "Legitimate sites rarely do this.")),
            Map.entry("LINK_SHORTENER", new ClueText(EmlStrength.MEDIUM,
                    "Linkul folosește un serviciu de scurtare, care ascunde adresa reală de destinație.",
                    "The link uses a URL shortener, which hides the real destination.")),
            Map.entry("LINK_NON_HTTPS", new ClueText(EmlStrength.LOW,
                    "Linkul folosește HTTP necriptat. Datele introduse pe o astfel de pagină pot fi citite pe drum.",
                    "The link uses unencrypted HTTP. Data entered on such a page can be read in transit.")),
            Map.entry("PRESSURE_LANGUAGE", new ClueText(EmlStrength.MEDIUM,
                    "Mesajul folosește limbaj de urgență sau presiune. Atacatorii vor să acționezi repede, "
                            + "fără să verifici.",
                    "The message uses urgent or pressuring language. Attackers want you to act quickly, "
                            + "without checking.")),
            Map.entry("ATTACHMENT_RISKY_TYPE", new ClueText(EmlStrength.HIGH,
                    "Atașamentul are un tip de fișier care poate rula cod (program, script, macro sau imagine de disc) "
                            + "sau o extensie dublă care ascunde tipul real. Nu îl deschide.",
                    "The attachment has a file type that can run code (program, script, macro or disk image) "
                            + "or a double extension that hides its real type. Do not open it.")),
            Map.entry("NO_AUTH_INFO", new ClueText(EmlStrength.LOW,
                    "Nu există informații despre SPF, DKIM sau DMARC în mesaj, deci nu putem spune nimic despre "
                            + "autentificarea expeditorului. Asta nu înseamnă că mesajul este fals.",
                    "There is no SPF, DKIM or DMARC information in the message, so nothing can be said about "
                            + "sender authentication. This does not mean the message is forged."))
    );

    static EmlClue clue(String code, String evidence) {
        ClueText t = CLUES.get(code);
        if (t == null) {
            throw new IllegalArgumentException("Cod de indiciu necunoscut: " + code);
        }
        return new EmlClue(code, t.strength(), EmlText.clean(evidence, EmlAnalyzer.MAX_FIELD_LENGTH), t.ro(), t.en());
    }

    /** Limitarile de baza, mereu prezente, in aceasta ordine. */
    static final List<EmlLimitation> BASE_LIMITATIONS = List.of(
            new EmlLimitation("CLUES_NOT_VERDICT",
                    "Rezultatul este un set de indicii, nu un verdict: nu spune dacă mesajul este sau nu phishing.",
                    "The result is a set of clues, not a verdict: it does not say whether the message is phishing."),
            new EmlLimitation("HEADERS_CAN_BE_FORGED",
                    "Antetele unui e-mail (expeditor, rezultatele SPF/DKIM/DMARC, lanțul Received) pot fi falsificate "
                            + "și nu au fost verificate independent.",
                    "E-mail headers (sender, SPF/DKIM/DMARC results, the Received chain) can be forged "
                            + "and were not independently verified."),
            new EmlLimitation("NOTHING_OPENED",
                    "Nu s-a deschis niciun link, nu s-a făcut nicio interogare DNS sau cerere în rețea "
                            + "și nu s-a analizat conținutul atașamentelor.",
                    "No link was opened, no DNS lookup or network request was made "
                            + "and attachment contents were not analyzed."),
            new EmlLimitation("ABSENCE_NOT_SAFE",
                    "Lipsa unui indiciu nu înseamnă că mesajul este sigur.",
                    "The absence of a clue does not mean the message is safe.")
    );

    static EmlLimitation limitation(String code) {
        return switch (code) {
            case "MIME_PARTS_LIMIT" -> new EmlLimitation(code,
                    "Mesajul are mai mult de " + EmlAnalyzer.MAX_MIME_PARTS + " de părți MIME; restul nu au fost analizate.",
                    "The message has more than " + EmlAnalyzer.MAX_MIME_PARTS + " MIME parts; the rest were not analyzed.");
            case "MIME_DEPTH_LIMIT" -> new EmlLimitation(code,
                    "Mesajul are structuri multipart imbricate pe mai mult de " + EmlAnalyzer.MAX_MULTIPART_DEPTH
                            + " niveluri; părțile mai adânci nu au fost analizate.",
                    "The message nests multipart structures deeper than " + EmlAnalyzer.MAX_MULTIPART_DEPTH
                            + " levels; deeper parts were not analyzed.");
            case "PART_HEADERS_LIMIT" -> new EmlLimitation(code,
                    "O parte MIME are mai mult de " + EmlAnalyzer.MAX_HEADERS + " de antete; antetele în plus au fost ignorate.",
                    "A MIME part has more than " + EmlAnalyzer.MAX_HEADERS + " headers; the extra headers were ignored.");
            case "LINKS_LIMIT" -> new EmlLimitation(code,
                    "Mesajul are mai mult de " + EmlAnalyzer.MAX_LINKS + " de linkuri; au fost analizate doar primele "
                            + EmlAnalyzer.MAX_LINKS + ".",
                    "The message has more than " + EmlAnalyzer.MAX_LINKS + " links; only the first "
                            + EmlAnalyzer.MAX_LINKS + " were analyzed.");
            case "CLUES_LIMIT" -> new EmlLimitation(code,
                    "Același tip de indiciu a apărut de prea multe ori; sunt afișate doar primele "
                            + EmlAnalyzer.MAX_CLUES_PER_CODE + " pentru fiecare tip.",
                    "The same kind of clue appeared too many times; only the first "
                            + EmlAnalyzer.MAX_CLUES_PER_CODE + " of each kind are shown.");
            case "TEXT_DECODE_FAILED" -> new EmlLimitation(code,
                    "O parte de text nu a putut fi decodată și nu a fost analizată.",
                    "A text part could not be decoded and was not analyzed.");
            case "DKIM_NOT_VERIFIED" -> new EmlLimitation(code,
                    "Mesajul are o semnătură DKIM, dar fără rezultat de verificare în antete. Aplicația nu verifică "
                            + "singură semnăturile (ar avea nevoie de DNS).",
                    "The message has a DKIM signature but no verification result in its headers. The application "
                            + "does not verify signatures itself (that would require DNS).");
            default -> throw new IllegalArgumentException("Cod de limitare necunoscut: " + code);
        };
    }

    /**
     * Expresii de urgenta/presiune (RO si EN), forma afisata. Cautarea se face fara diacritice
     * si fara diferente de litere mari/mici, doar pe cuvinte intregi.
     */
    static final List<String> PRESSURE_PHRASES = List.of(
            "urgent",
            "imediat",
            "contul tău va fi blocat",
            "contul tău a fost suspendat",
            "expiră astăzi",
            "ultima notificare",
            "immediately",
            "verify your account",
            "act now",
            "suspended",
            "your account will be locked",
            "expires today",
            "final notice");

    /** Extensii care pot rula cod: programe, scripturi, scurtaturi, imagini de disc, documente cu macro. */
    static final Set<String> RISKY_EXTENSIONS = Set.of(
            "exe", "scr", "com", "pif", "msi", "bat", "cmd", "js", "jse", "vbs", "vbe", "wsf", "ps1", "hta", "jar",
            "lnk", "iso", "img", "vhd", "docm", "xlsm", "pptm", "dotm", "xlam");
}
