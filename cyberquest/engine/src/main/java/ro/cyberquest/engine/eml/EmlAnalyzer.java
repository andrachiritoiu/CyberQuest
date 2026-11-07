package ro.cyberquest.engine.eml;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * B11: analiza unui fisier .eml, logica pura (fara retea, fara DNS, fara disc, fara Spring).
 *
 * <p>Rezultatul este un set de INDICII, nu un verdict. Nu exista "este phishing: da/nu" si nici scor unic.
 * Functia este P3 (bonus) si nu are nicio legatura cu scorul retelei sau cu CSV-urile oficiale.
 *
 * <ul>
 *   <li>Linkurile nu se deschid; se citeste doar textul lor. In rezultat apar doar domenii "defanged".</li>
 *   <li>Atasamentele nu se decodeaza, nu se salveaza si nu se executa: doar nume curatat, tip declarat, dimensiune.</li>
 *   <li>HTML-ul nu se interpreteaza si nu se returneaza; se extrag doar ancorele, cu un parser manual.</li>
 *   <li>Tot textul este nesigur: fara caractere de control, max. {@value #MAX_FIELD_LENGTH} caractere pe camp;
 *       limite pentru antete, parti MIME, adancime multipart si linkuri. La depasire analiza continua
 *       controlat si apare o limitare; un fisier inutilizabil da {@link EmlParseException}.</li>
 *   <li>Determinist: aceeasi intrare da exact acelasi rezultat (Locale.ROOT, ordine stabila).</li>
 * </ul>
 *
 * Instantele nu au stare si pot fi folosite din mai multe fire.
 */
public final class EmlAnalyzer {

    /** Dimensiunea maxima primita: 1 MiB. */
    public static final int MAX_EML_BYTES = 1024 * 1024;
    public static final int MAX_FIELD_LENGTH = 200;
    public static final int MAX_HEADERS = 200;
    public static final int MAX_MIME_PARTS = 50;
    public static final int MAX_MULTIPART_DEPTH = 5;
    public static final int MAX_LINKS = 100;
    public static final int MAX_CLUES_PER_CODE = 10;
    static final int MAX_RECEIVED_LISTED = 50;
    private static final int MAX_ANCHORS_SCANNED = 1000;

    /** Cel putin unul trebuie sa existe ca fisierul sa fie considerat e-mail. */
    private static final Set<String> MAIL_HEADERS = Set.of("from", "to", "cc", "subject", "date", "message-id",
            "received", "return-path", "reply-to", "sender", "mime-version");

    private static final Pattern AUTH_RESULT = Pattern.compile("(?i)(?:^|[;\\s])(spf|dkim|dmarc)\\s*=\\s*([a-z]+)");
    private static final Pattern FIRST_WORD = Pattern.compile("^\\s*([A-Za-z]+)");
    private static final Pattern RECEIVED_FROM = Pattern.compile("(?i)(?:^|\\s)from\\s+([^\\s;()\\[\\]]+)");
    private static final Pattern RECEIVED_BY = Pattern.compile("(?i)(?:^|\\s)by\\s+([^\\s;()\\[\\]]+)");
    private static final Pattern PLAIN_URL = Pattern.compile("(?i)https?://[^\\s<>\"'()\\[\\]{}]+");

    /** Analizeaza un flux; se citesc cel mult {@link #MAX_EML_BYTES} + 1 octeti. */
    public EmlAnalysis analyze(InputStream input) throws EmlParseException, IOException {
        if (input == null) {
            throw new EmlParseException(EmlParseException.Code.EML_EMPTY, "No e-mail input.");
        }
        return analyze(input.readNBytes(MAX_EML_BYTES + 1));
    }

    public EmlAnalysis analyze(byte[] eml) throws EmlParseException {
        if (eml == null || eml.length == 0) {
            throw new EmlParseException(EmlParseException.Code.EML_EMPTY, "The e-mail file is empty.");
        }
        if (eml.length > MAX_EML_BYTES) {
            throw new EmlParseException(EmlParseException.Code.EML_TOO_LARGE, "The e-mail file exceeds 1 MiB.");
        }
        if (isBlank(eml)) {
            throw new EmlParseException(EmlParseException.Code.EML_EMPTY, "The e-mail file contains only whitespace.");
        }
        try {
            return analyzeChecked(eml);
        } catch (RuntimeException e) {
            // Nicio intrare nu are voie sa produca un crash: devine o eroare controlata.
            throw new EmlParseException(EmlParseException.Code.EML_INVALID, "The e-mail file could not be analyzed.", e);
        }
    }

    private EmlAnalysis analyzeChecked(byte[] eml) throws EmlParseException {
        String message = new String(eml, StandardCharsets.ISO_8859_1);
        if (message.startsWith("ï»¿")) { // BOM UTF-8 citit ca ISO-8859-1
            message = message.substring(3);
        }
        EmlMime.Entity top = EmlMime.split(message);
        if (looksBinary(top.headerBlock())) {
            throw invalid("The header section contains binary data.");
        }
        EmlMime.Headers headers = EmlMime.parseHeaders(top.headerBlock(), MAX_HEADERS, true);
        if (headers.overflow()) {
            throw invalid("More than " + MAX_HEADERS + " headers.");
        }
        if (!headers.startsWithHeader() || headers.list().stream().noneMatch(h -> MAIL_HEADERS.contains(h.name()))) {
            throw invalid("No valid e-mail headers.");
        }

        Set<String> limits = new LinkedHashSet<>();
        EmlHeaders summary = headers(headers);
        EmlAuthentication auth = authentication(headers);
        if (auth.dkim() == EmlAuthStatus.SIGNED_UNVERIFIED) {
            limits.add("DKIM_NOT_VERIFIED");
        }

        Walk walk = new Walk();
        walk(headers, top.body(), 0, walk);
        if (walk.partsLimit) {
            limits.add("MIME_PARTS_LIMIT");
        }
        if (walk.depthLimit) {
            limits.add("MIME_DEPTH_LIMIT");
        }
        if (walk.partHeadersLimit) {
            limits.add("PART_HEADERS_LIMIT");
        }
        if (walk.decodeFailed) {
            limits.add("TEXT_DECODE_FAILED");
        }

        Clues clues = new Clues();
        addHeaderClues(summary, auth, clues);
        List<EmlLink> links = links(walk.texts, clues, limits);
        addPressureClues(summary.subject(), walk.texts, clues);
        for (EmlAttachment a : walk.attachments) {
            if (a.risky()) {
                clues.add("ATTACHMENT_RISKY_TYPE", a.filename());
            }
        }
        if (clues.truncated) {
            limits.add("CLUES_LIMIT");
        }

        List<EmlLimitation> limitations = new ArrayList<>(EmlCatalog.BASE_LIMITATIONS);
        for (String code : limits) {
            limitations.add(EmlCatalog.limitation(code));
        }
        return new EmlAnalysis(summary, auth, clues.sorted(), links, walk.attachments, limitations);
    }

    // ---------------------------------------------------------------- antete

    private static EmlHeaders headers(EmlMime.Headers h) {
        List<String> received = h.all("received");
        List<EmlReceivedHop> hops = new ArrayList<>();
        for (String r : received) {
            if (hops.size() >= MAX_RECEIVED_LISTED) {
                break;
            }
            String v = EmlText.utf8(r);
            hops.add(new EmlReceivedHop(group(RECEIVED_FROM, v), group(RECEIVED_BY, v)));
        }
        String subject = h.first("subject");
        return new EmlHeaders(
                EmlAddresses.parse(EmlText.utf8(h.first("from"))),
                EmlAddresses.parse(EmlText.utf8(h.first("reply-to"))),
                EmlAddresses.parse(EmlText.utf8(h.first("return-path"))),
                subject == null ? null
                        : EmlText.clean(EmlText.redact(EmlText.decodeEncodedWords(EmlText.utf8(subject))), MAX_FIELD_LENGTH),
                EmlText.clean(EmlText.redact(EmlText.utf8(h.first("date"))), MAX_FIELD_LENGTH),
                received.size(),
                hops);
    }

    private static String group(Pattern p, String value) {
        Matcher m = p.matcher(value);
        return m.find() ? EmlText.clean(m.group(1), MAX_FIELD_LENGTH) : null;
    }

    /**
     * Primul Authentication-Results (cel mai de sus = adaugat ultimul, de serverul care a primit mesajul);
     * apoi Received-SPF pentru SPF si DKIM-Signature (fara rezultat) pentru DKIM.
     */
    private static EmlAuthentication authentication(EmlMime.Headers h) {
        Map<String, EmlAuthStatus> found = new HashMap<>();
        String results = h.first("authentication-results");
        if (results != null) {
            Matcher m = AUTH_RESULT.matcher(results);
            while (m.find()) {
                found.putIfAbsent(m.group(1).toLowerCase(Locale.ROOT), EmlAuthStatus.fromWord(m.group(2)));
            }
        }
        if (!found.containsKey("spf")) {
            String receivedSpf = h.first("received-spf");
            if (receivedSpf != null) {
                Matcher m = FIRST_WORD.matcher(receivedSpf);
                found.put("spf", m.find() ? EmlAuthStatus.fromWord(m.group(1)) : EmlAuthStatus.UNKNOWN);
            }
        }
        if (!found.containsKey("dkim") && h.has("dkim-signature")) {
            found.put("dkim", EmlAuthStatus.SIGNED_UNVERIFIED);
        }
        return new EmlAuthentication(
                found.getOrDefault("spf", EmlAuthStatus.NOT_AVAILABLE),
                found.getOrDefault("dkim", EmlAuthStatus.NOT_AVAILABLE),
                found.getOrDefault("dmarc", EmlAuthStatus.NOT_AVAILABLE));
    }

    private static void addHeaderClues(EmlHeaders h, EmlAuthentication auth, Clues clues) {
        String from = h.from() == null ? null : h.from().domain();
        if (from != null && h.replyTo() != null && !EmlUrls.related(from, h.replyTo().domain())) {
            clues.add("FROM_REPLYTO_MISMATCH",
                    "From: " + EmlText.defang(from) + "; Reply-To: " + EmlText.defang(h.replyTo().domain()));
        }
        if (from != null && h.returnPath() != null && !EmlUrls.related(from, h.returnPath().domain())) {
            clues.add("FROM_RETURNPATH_MISMATCH",
                    "From: " + EmlText.defang(from) + "; Return-Path: " + EmlText.defang(h.returnPath().domain()));
        }
        if (auth.spf() == EmlAuthStatus.FAIL) {
            clues.add("SPF_FAIL", "spf=fail");
        }
        if (auth.dkim() == EmlAuthStatus.FAIL) {
            clues.add("DKIM_FAIL", "dkim=fail");
        }
        if (auth.dmarc() == EmlAuthStatus.FAIL) {
            clues.add("DMARC_FAIL", "dmarc=fail");
        }
        if (!auth.hasAnyResult()) {
            clues.add("NO_AUTH_INFO", "spf, dkim, dmarc: —");
        }
    }

    // ---------------------------------------------------------------- MIME

    private record TextPart(boolean html, String text) {
    }

    private static final class Walk {
        int parts;
        boolean partsLimit;
        boolean depthLimit;
        boolean partHeadersLimit;
        boolean decodeFailed;
        final List<TextPart> texts = new ArrayList<>();
        final List<EmlAttachment> attachments = new ArrayList<>();
    }

    /** {@code depth} = numarul de niveluri multipart deasupra acestei parti (mesajul = 0). */
    private static void walk(EmlMime.Headers headers, String body, int depth, Walk w) {
        if (w.parts >= MAX_MIME_PARTS) {
            w.partsLimit = true;
            return;
        }
        w.parts++;
        EmlMime.Value type = EmlMime.contentType(headers.first("content-type"));
        String media = type.main();
        if (media.startsWith("multipart/")) {
            if (depth >= MAX_MULTIPART_DEPTH) {
                w.depthLimit = true;
                return;
            }
            String boundary = type.params().get("boundary");
            if (!EmlMime.validBoundary(boundary)) {
                return;
            }
            for (String part : EmlMime.parts(body, boundary, MAX_MIME_PARTS + 1)) {
                if (w.parts >= MAX_MIME_PARTS) {
                    w.partsLimit = true;
                    return;
                }
                EmlMime.Entity entity = EmlMime.split(part);
                EmlMime.Headers partHeaders = EmlMime.parseHeaders(entity.headerBlock(), MAX_HEADERS, false);
                if (partHeaders.overflow()) {
                    w.partHeadersLimit = true;
                }
                walk(partHeaders, entity.body(), depth + 1, w);
            }
            return;
        }

        EmlMime.Value disposition = EmlMime.parseValue(headers.first("content-disposition"));
        String filename = EmlMime.param(disposition, "filename");
        if (filename == null) {
            filename = EmlMime.param(type, "name");
        }
        String encoding = headers.first("content-transfer-encoding");
        encoding = encoding == null ? "" : encoding.strip().toLowerCase(Locale.ROOT);
        boolean text = media.equals("text/plain") || media.equals("text/html");
        boolean attachment = disposition != null && disposition.main().equals("attachment");
        if (attachment || filename != null || !text) {
            w.attachments.add(attachment(filename, media, body, encoding));
            return; // continutul nu se decodeaza
        }

        byte[] raw = body.getBytes(StandardCharsets.ISO_8859_1);
        byte[] bytes;
        if (encoding.equals("base64")) {
            try {
                bytes = Base64.getMimeDecoder().decode(raw);
            } catch (IllegalArgumentException e) {
                w.decodeFailed = true;
                return;
            }
        } else if (encoding.equals("quoted-printable")) {
            bytes = EmlText.decodeQuotedPrintable(raw);
        } else {
            bytes = raw;
        }
        Charset charset = EmlText.charset(EmlMime.param(type, "charset"), StandardCharsets.UTF_8);
        w.texts.add(new TextPart(media.equals("text/html"), new String(bytes, charset)));
    }

    private static EmlAttachment attachment(String filename, String media, String body, String encoding) {
        String full = filename == null ? null : EmlText.clean(baseName(filename), Integer.MAX_VALUE - 1);
        long size;
        if (encoding.equals("base64")) {
            long chars = 0;
            for (int i = 0; i < body.length(); i++) {
                char c = body.charAt(i);
                if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '+' || c == '/') {
                    chars++;
                }
            }
            size = chars * 3 / 4;
        } else {
            size = body.length();
        }
        return new EmlAttachment(EmlText.cleanKeepTail(full, MAX_FIELD_LENGTH), media, size, risky(full));
    }

    private static String baseName(String name) {
        String n = name.replace('\\', '/');
        return n.substring(n.lastIndexOf('/') + 1);
    }

    /** Extensie riscanta (si dubla extensie, ex. factura.pdf.exe). Windows ignora punctele/spatiile de la final. */
    static boolean risky(String filename) {
        if (filename == null) {
            return false;
        }
        String n = filename.toLowerCase(Locale.ROOT).strip();
        while (n.endsWith(".") || n.endsWith(" ")) {
            n = n.substring(0, n.length() - 1);
        }
        int dot = n.lastIndexOf('.');
        return dot >= 0 && EmlCatalog.RISKY_EXTENSIONS.contains(n.substring(dot + 1));
    }

    // ---------------------------------------------------------------- linkuri

    private static List<EmlLink> links(List<TextPart> texts, Clues clues, Set<String> limits) {
        Set<EmlLink> unique = new LinkedHashSet<>();
        int analyzed = 0;
        outer:
        for (TextPart part : texts) {
            if (part.html()) {
                for (EmlHtml.Anchor a : EmlHtml.anchors(part.text(), MAX_ANCHORS_SCANNED)) {
                    EmlUrls.Target t = EmlUrls.parse(EmlText.decodeEntities(a.href()));
                    if (t == null) {
                        continue; // mailto:, tel:, #, javascript: ... nu sunt linkuri web
                    }
                    if (analyzed >= MAX_LINKS) {
                        limits.add("LINKS_LIMIT");
                        break outer;
                    }
                    analyzed++;
                    unique.add(link(EmlUrls.displayDomain(a.text()), t, clues));
                }
            } else {
                Matcher m = PLAIN_URL.matcher(part.text());
                while (m.find()) {
                    EmlUrls.Target t = EmlUrls.parse(m.group());
                    if (t == null) {
                        continue;
                    }
                    if (analyzed >= MAX_LINKS) {
                        limits.add("LINKS_LIMIT");
                        break outer;
                    }
                    analyzed++;
                    unique.add(link(null, t, clues));
                }
            }
        }
        return List.copyOf(unique);
    }

    private static EmlLink link(String display, EmlUrls.Target t, Clues clues) {
        String host = t.host();
        boolean ip = EmlUrls.isIpHost(host);
        boolean shortener = !ip && EmlUrls.isShortener(host);
        boolean mismatch = display != null && !EmlUrls.related(display, host);
        String target = EmlText.defangUrl(t.https(), host);
        if (mismatch) {
            clues.add("LINK_DISPLAY_MISMATCH", EmlText.defang(display) + " → " + EmlText.defang(host));
        }
        if (ip) {
            clues.add("LINK_IP_ADDRESS", target);
        }
        if (shortener) {
            clues.add("LINK_SHORTENER", target);
        }
        if (!t.https()) {
            clues.add("LINK_NON_HTTPS", target);
        }
        return new EmlLink(EmlText.defang(display), EmlText.defang(host), t.https(), mismatch, ip, shortener);
    }

    // ---------------------------------------------------------------- limbaj de presiune

    private static void addPressureClues(String subject, List<TextPart> texts, Clues clues) {
        StringBuilder corpus = new StringBuilder();
        if (subject != null) {
            corpus.append(subject).append('\n');
        }
        for (TextPart part : texts) {
            corpus.append(part.html() ? EmlHtml.visibleText(part.text()) : part.text()).append('\n');
        }
        String haystack = EmlText.normalizeForMatch(corpus.toString());
        for (String phrase : EmlCatalog.PRESSURE_PHRASES) {
            if (containsWord(haystack, EmlText.normalizeForMatch(phrase))) {
                clues.add("PRESSURE_LANGUAGE", phrase); // evidenta = expresia, nu textul mesajului
            }
        }
    }

    private static boolean containsWord(String haystack, String needle) {
        int from = 0;
        while (true) {
            int i = haystack.indexOf(needle, from);
            if (i < 0) {
                return false;
            }
            int end = i + needle.length();
            boolean startOk = i == 0 || !Character.isLetterOrDigit(haystack.codePointBefore(i));
            boolean endOk = end == haystack.length() || !Character.isLetterOrDigit(haystack.codePointAt(end));
            if (startOk && endOk) {
                return true;
            }
            from = i + 1;
        }
    }

    // ---------------------------------------------------------------- utilitare

    /** Indiciile, fara duplicate (cod + evidenta), max. {@link #MAX_CLUES_PER_CODE} pe cod. */
    private static final class Clues {
        private final Map<String, EmlClue> byKey = new LinkedHashMap<>();
        private final Map<String, Integer> perCode = new HashMap<>();
        private final Set<String> seen = new HashSet<>();
        boolean truncated;

        void add(String code, String evidence) {
            EmlClue clue = EmlCatalog.clue(code, evidence);
            String key = code + '\u0000' + clue.evidence();
            if (!seen.add(key)) {
                return;
            }
            int count = perCode.merge(code, 1, Integer::sum);
            if (count > MAX_CLUES_PER_CODE) {
                truncated = true;
                return;
            }
            byKey.put(key, clue);
        }

        List<EmlClue> sorted() {
            List<EmlClue> list = new ArrayList<>(byKey.values());
            list.sort(EmlClue.ORDER);
            return list;
        }
    }

    private static boolean isBlank(byte[] bytes) {
        for (byte b : bytes) {
            if (b != ' ' && b != '\t' && b != '\r' && b != '\n' && b != '\f') {
                return false;
            }
        }
        return true;
    }

    /** NUL sau peste 1% caractere de control (in afara de tab/CR/LF) in zona de antete. */
    private static boolean looksBinary(String headerBlock) {
        int control = 0;
        for (int i = 0; i < headerBlock.length(); i++) {
            char c = headerBlock.charAt(i);
            if (c == 0) {
                return true;
            }
            if ((c < 0x20 && c != '\t' && c != '\r' && c != '\n') || c == 0x7F) {
                control++;
            }
        }
        return control * 100L > headerBlock.length();
    }

    private static EmlParseException invalid(String message) {
        return new EmlParseException(EmlParseException.Code.EML_INVALID, message);
    }
}
