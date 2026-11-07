package ro.cyberquest.engine.eml;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Random;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * B11. Toate fixturile sunt generate aici, doar cu domenii rezervate (example.com/.org/.net, .test, .invalid),
 * adrese IP de documentare (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24) si nume inventate.
 * Niciun test nu foloseste reteaua.
 */
class EmlAnalyzerTest {

    private final EmlAnalyzer analyzer = new EmlAnalyzer();

    /** Fisierele .eml reale au CRLF. */
    static byte[] eml(String text) {
        return text.replace("\r\n", "\n").replace("\n", "\r\n").getBytes(StandardCharsets.UTF_8);
    }

    static String b64(String s) {
        return Base64.getEncoder().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    static String b64Wrapped(String s) {
        return Base64.getMimeEncoder(76, "\n".getBytes(StandardCharsets.US_ASCII))
                .encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    private static List<String> codes(EmlAnalysis a) {
        return a.clues().stream().map(EmlClue::code).toList();
    }

    private static List<String> summary(EmlAnalysis a) {
        return a.clues().stream().map(c -> c.strength().wireName() + "|" + c.code() + "|" + c.evidence()).toList();
    }

    private static List<String> limitationCodes(EmlAnalysis a) {
        return a.limitations().stream().map(EmlLimitation::code).toList();
    }

    private static final List<String> BASE = List.of("CLUES_NOT_VERDICT", "HEADERS_CAN_BE_FORGED", "NOTHING_OPENED",
            "ABSENCE_NOT_SAFE");

    static final String LEGIT = """
            Return-Path: <bounce@mail.example.com>
            Received: from mail.example.com (mail.example.com [192.0.2.10])
            \tby mx.example.org with ESMTPS id 4f2a; Mon, 2 Nov 2026 10:00:01 +0000
            Received: from app.example.com by mail.example.com; Mon, 2 Nov 2026 10:00:00 +0000
            Authentication-Results: mx.example.org; spf=pass smtp.mailfrom=mail.example.com;
             dkim=pass header.d=example.com; dmarc=pass header.from=example.com
            From: Echipa Exemplu <noreply@example.com>
            Reply-To: suport@example.com
            To: ana.popescu@example.org
            Subject: Factura lunară
            Date: Mon, 2 Nov 2026 10:00:00 +0000
            Message-ID: <1@example.com>
            MIME-Version: 1.0
            Content-Type: text/html; charset=utf-8

            <p>Bună, Ana!</p>
            <p>Factura este disponibilă în <a href="https://www.example.com/cont">www.example.com</a>.</p>
            """;

    static final String PHISHING = """
            Return-Path: <bounce@bulk.example.net>
            Received: from unknown (HELO mailer.example.net) (203.0.113.7) by mx.example.org; Mon, 2 Nov 2026 10:00:00 +0000
            Authentication-Results: mx.example.org; spf=fail smtp.mailfrom=bulk.example.net; dkim=none;
             dmarc=fail header.from=example-bank.test
            From: "Example Bank" <securitate@example-bank.test>
            Reply-To: <recuperare@example.invalid>
            To: <ion.ionescu@example.org>
            Subject: =?UTF-8?Q?Urgent:_contul_t=C4=83u_va_fi_blocat?=
            Date: Mon, 2 Nov 2026 10:00:00 +0000
            MIME-Version: 1.0
            Content-Type: text/html; charset=utf-8

            <p>Bună ziua,</p><p>Contul tău va fi blocat. Verifică imediat datele:</p>
            <p><a href="https://login.example.invalid/x?u=1">example-bank.test</a></p>
            """;

    // ------------------------------------------------------------------ 1

    @Test
    void legitimateMessageHasNoStrongCluesAndAlwaysHasLimitations() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml(LEGIT));

        assertTrue(a.clues().stream().noneMatch(c -> c.strength() == EmlStrength.HIGH), summary(a).toString());
        assertEquals(List.of(), summary(a));
        assertEquals(BASE, limitationCodes(a));
        a.limitations().forEach(l -> {
            assertFalse(l.ro().isBlank());
            assertFalse(l.en().isBlank());
        });

        assertEquals("n***@example.com", a.headers().from().masked());
        assertEquals("example.com", a.headers().from().domain());
        assertEquals("example.com", a.headers().replyTo().domain());
        assertEquals("mail.example.com", a.headers().returnPath().domain());
        assertEquals("Factura lunară", a.headers().subject());
        assertEquals("Mon, 2 Nov 2026 10:00:00 +0000", a.headers().date());
        assertEquals(2, a.headers().receivedHops());
        assertEquals(new EmlReceivedHop("mail.example.com", "mx.example.org"), a.headers().received().get(0));
        assertEquals(new EmlAuthentication(EmlAuthStatus.PASS, EmlAuthStatus.PASS, EmlAuthStatus.PASS), a.authentication());
        assertEquals(List.of(new EmlLink("www[.]example[.]com", "www[.]example[.]com", true, false, false, false)),
                a.links());
        assertEquals(List.of(), a.attachments());
    }

    // ------------------------------------------------------------------ 2

    @Test
    void fictionalPhishingProducesExpectedCluesWithEvidence() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml(PHISHING));

        assertEquals(List.of(
                "high|DMARC_FAIL|dmarc=fail",
                "high|LINK_DISPLAY_MISMATCH|example-bank[.]test → login[.]example[.]invalid",
                "medium|FROM_REPLYTO_MISMATCH|From: example-bank[.]test; Reply-To: example[.]invalid",
                "medium|PRESSURE_LANGUAGE|contul tău va fi blocat",
                "medium|PRESSURE_LANGUAGE|imediat",
                "medium|PRESSURE_LANGUAGE|urgent",
                "medium|SPF_FAIL|spf=fail",
                "low|FROM_RETURNPATH_MISMATCH|From: example-bank[.]test; Return-Path: bulk[.]example[.]net"),
                summary(a));
        assertFalse(codes(a).contains("DKIM_FAIL"), "dkim=none nu este fail");
        assertEquals(new EmlAuthentication(EmlAuthStatus.FAIL, EmlAuthStatus.NONE, EmlAuthStatus.FAIL), a.authentication());

        assertEquals("s***@example-bank.test", a.headers().from().masked());
        assertEquals("r***@example.invalid", a.headers().replyTo().masked());
        assertEquals("Urgent: contul tău va fi blocat", a.headers().subject());
        assertEquals(List.of(new EmlLink("example-bank[.]test", "login[.]example[.]invalid", true, true, false, false)),
                a.links());
        for (EmlClue c : a.clues()) {
            assertFalse(c.explanationRo().isBlank());
            assertFalse(c.explanationEn().isBlank());
        }
        assertEquals(BASE, limitationCodes(a));

        String all = a.toString();
        assertFalse(all.contains("securitate@"), "fara adrese complete");
        assertFalse(all.contains("recuperare@"), "fara adrese complete");
        assertFalse(all.contains("ion.ionescu"), "destinatarul nu apare");
        assertFalse(all.contains("Bună ziua"), "fara corpul mesajului");
        assertFalse(all.contains("https://"), "fara URL-uri complete");
    }

    // ------------------------------------------------------------------ 3

    @Test
    void ipAddressShortenerAndPlainHttpLinks() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                From: Magazin <oferte@example.com>
                Subject: Oferte
                Date: Mon, 2 Nov 2026 10:00:00 +0000
                Content-Type: text/plain; charset=utf-8

                Vezi: http://192.0.2.15/login
                Scurt: https://bit.ly/3xYz
                Info: http://example.org/info.
                Truc: https://example-bank.test@198.51.100.20:8443/cont
                """));

        assertEquals(List.of(
                "high|LINK_IP_ADDRESS|hxxp://192[.]0[.]2[.]15",
                "high|LINK_IP_ADDRESS|hxxps://198[.]51[.]100[.]20",
                "medium|LINK_SHORTENER|hxxps://bit[.]ly",
                "low|LINK_NON_HTTPS|hxxp://192[.]0[.]2[.]15",
                "low|LINK_NON_HTTPS|hxxp://example[.]org",
                "low|NO_AUTH_INFO|spf, dkim, dmarc: —"), summary(a));
        assertEquals(List.of(
                new EmlLink(null, "192[.]0[.]2[.]15", false, false, true, false),
                new EmlLink(null, "bit[.]ly", true, false, false, true),
                new EmlLink(null, "example[.]org", false, false, false, false),
                new EmlLink(null, "198[.]51[.]100[.]20", true, false, true, false)), a.links());
        assertEquals(new EmlAuthentication(EmlAuthStatus.NOT_AVAILABLE, EmlAuthStatus.NOT_AVAILABLE,
                EmlAuthStatus.NOT_AVAILABLE), a.authentication());
    }

    @Test
    void numericAndBracketedHostsAreIpAddresses() {
        assertTrue(EmlUrls.isIpHost("3232235777"));
        assertTrue(EmlUrls.isIpHost("0xc0.0xa8.1.1"));
        assertTrue(EmlUrls.isIpHost("[2001:db8::1]"));
        assertFalse(EmlUrls.isIpHost("example.com"));
        assertFalse(EmlUrls.isIpHost("1.example"));
    }

    // ------------------------------------------------------------------ 4

    @Test
    void riskyAttachmentsAreReportedWithoutTheirContent() throws Exception {
        String rtlo = "=?UTF-8?B?" + b64("poza‮gpj.exe") + "?=";
        EmlAnalysis a = analyzer.analyze(eml("""
                From: Contabilitate <factura@example.com>
                To: <client@example.org>
                Subject: Factura
                Date: Mon, 2 Nov 2026 10:00:00 +0000
                MIME-Version: 1.0
                Content-Type: multipart/mixed; boundary="==b1=="

                Preambul ignorat.
                --==b1==
                Content-Type: text/plain; charset=utf-8

                Găsiți factura atașată.
                --==b1==
                Content-Type: application/octet-stream; name="factura.pdf.exe"
                Content-Disposition: attachment; filename="factura.pdf.exe"
                Content-Transfer-Encoding: base64

                %s
                --==b1==
                Content-Type: application/vnd.ms-word.document.macroEnabled.12
                Content-Disposition: attachment; filename*=UTF-8''raport%%20lunar.docm
                Content-Transfer-Encoding: base64

                %s
                --==b1==
                Content-Type: image/jpeg; name="%s"
                Content-Transfer-Encoding: base64

                %s
                --==b1==
                Content-Type: text/plain; name="note.txt"
                Content-Disposition: attachment; filename="../../etc/note.txt"

                SECRET-PAYLOAD-TEXT http://203.0.113.9/
                --==b1==--
                Epilog ignorat.
                """.formatted(b64("MZ-SECRET-PAYLOAD-EXE"), b64("SECRET-PAYLOAD-DOCM"), rtlo,
                b64("SECRET-PAYLOAD-JPG"))));

        assertEquals(List.of(
                new EmlAttachment("factura.pdf.exe", "application/octet-stream", 21, true),
                new EmlAttachment("raport lunar.docm", "application/vnd.ms-word.document.macroenabled.12", 19, true),
                new EmlAttachment("pozagpj.exe", "image/jpeg", 18, true),
                new EmlAttachment("note.txt", "text/plain", 39, false)), a.attachments());
        assertEquals(List.of(
                "high|ATTACHMENT_RISKY_TYPE|factura.pdf.exe",
                "high|ATTACHMENT_RISKY_TYPE|pozagpj.exe",
                "high|ATTACHMENT_RISKY_TYPE|raport lunar.docm",
                "low|NO_AUTH_INFO|spf, dkim, dmarc: —"), summary(a));
        assertEquals(List.of(), a.links(), "textul unui atasament nu se analizeaza");

        String all = a.toString();
        assertFalse(all.contains("SECRET-PAYLOAD"), all);
        assertFalse(all.contains(b64("MZ-SECRET-PAYLOAD-EXE")), all);
        assertFalse(all.contains("Găsiți"), "fara corpul mesajului");
        assertFalse(all.contains("‮"), "fara caractere bidi");
    }

    @Test
    void riskyExtensionRules() {
        for (String name : List.of("a.exe", "a.SCR", "a.js", "a.vbs", "a.bat", "a.iso", "a.lnk", "a.docm", "a.xlsm",
                "factura.pdf.exe", "factura.pdf.exe. ", "x.ps1")) {
            assertTrue(EmlAnalyzer.risky(name), name);
        }
        for (String name : List.of("a.pdf", "a.docx", "exe", "a.exe.pdf", "readme")) {
            assertFalse(EmlAnalyzer.risky(name), name);
        }
    }

    // ------------------------------------------------------------------ 5

    @Test
    void encodedWordsAndFoldedHeaders() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                From: =?UTF-8?B?%s?=
                 <stefan@example.org>
                Subject: =?UTF-8?B?%s?=
                  =?ISO-8859-2?Q?_din_noiembrie_=BAi_decembrie?=
                Date: Tue, 3 Nov 2026 08:00:00
                 +0200
                Received: from a.example.org
                \tby b.example.org; Tue, 3 Nov 2026 08:00:00 +0200
                Content-Type: text/plain

                Salut
                """.formatted(b64("Ștefan <fals@example.invalid>"), b64("Factură"))));

        assertEquals("Factură din noiembrie şi decembrie", a.headers().subject());
        assertEquals("Tue, 3 Nov 2026 08:00:00 +0200", a.headers().date());
        // adresa vine din <...> real, nu din numele afisat codat (care contine o adresa falsa)
        assertEquals("s***@example.org", a.headers().from().masked());
        assertEquals(1, a.headers().receivedHops());
        assertEquals(new EmlReceivedHop("a.example.org", "b.example.org"), a.headers().received().get(0));

        EmlAnalysis raw = analyzer.analyze(eml("""
                From: ana@example.org
                Subject: Întâlnire mâine, ora 10
                Content-Type: text/plain

                x
                """));
        assertEquals("Întâlnire mâine, ora 10", raw.headers().subject());
    }

    // ------------------------------------------------------------------ 6

    @Test
    void multipartAlternativeWithBase64AndQuotedPrintable() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                From: Echipa <info@example.com>
                Subject: Newsletter
                Date: Mon, 2 Nov 2026 10:00:00 +0000
                MIME-Version: 1.0
                Content-Type: multipart/alternative; boundary=alt42

                --alt42
                Content-Type: text/plain; charset=utf-8
                Content-Transfer-Encoding: base64

                %s
                --alt42
                Content-Type: text/html; charset=iso-8859-2
                Content-Transfer-Encoding: quoted-printable

                <p>Ofert=E3 special=E3. Expir=E3 ast=E3zi!</p><a href=3D"https://www.exa=
                mple.com/x">www.example.com</a>
                --alt42--
                """.formatted(b64Wrapped("Act now: oferta se termină.\nDetalii: https://www.example.com/promo\n"
                + "x".repeat(120)))));

        assertEquals(List.of(
                "medium|PRESSURE_LANGUAGE|act now",
                "medium|PRESSURE_LANGUAGE|expiră astăzi",
                "low|NO_AUTH_INFO|spf, dkim, dmarc: —"), summary(a));
        assertEquals(List.of(
                new EmlLink(null, "www[.]example[.]com", true, false, false, false),
                new EmlLink("www[.]example[.]com", "www[.]example[.]com", true, false, false, false)), a.links());
        assertEquals(BASE, limitationCodes(a));
    }

    /** {@code levels} multipart-uri imbricate cu un text la mijloc (antete + corp). */
    private static String nested(int levels, String core) {
        String entity = "Content-Type: text/plain\n\n" + core + "\n";
        for (int i = levels; i >= 1; i--) {
            entity = "Content-Type: multipart/mixed; boundary=\"lvl" + i + "\"\n\n--lvl" + i + "\n" + entity
                    + "\n--lvl" + i + "--\n";
        }
        return entity;
    }

    private static String withSurface(String deepEntity) {
        return "From: a@example.com\nSubject: Test\nContent-Type: multipart/mixed; boundary=top\n\n"
                + "--top\nContent-Type: text/plain\n\nact now\n--top\n" + deepEntity + "\n--top--\n";
    }

    @Test
    void nestedMultipartBeyondDepthLimitIsHandledInAControlledWay() throws Exception {
        EmlAnalysis deep = analyzer.analyze(eml(withSurface(nested(7, "verify your account"))));
        assertTrue(limitationCodes(deep).contains("MIME_DEPTH_LIMIT"), limitationCodes(deep).toString());
        assertTrue(summary(deep).contains("medium|PRESSURE_LANGUAGE|act now"), "partea de la suprafata e analizata");
        assertFalse(summary(deep).contains("medium|PRESSURE_LANGUAGE|verify your account"), "partea prea adanca nu");
        assertTrue(limitationCodes(deep).containsAll(BASE));

        // 1 (top) + 4 = 5 niveluri: limita permisa, totul se analizeaza
        EmlAnalysis ok = analyzer.analyze(eml(withSurface(nested(4, "verify your account"))));
        assertFalse(limitationCodes(ok).contains("MIME_DEPTH_LIMIT"));
        assertTrue(summary(ok).contains("medium|PRESSURE_LANGUAGE|verify your account"));
    }

    @Test
    void tooManyPartsLinksAndCluesAreLimited() throws Exception {
        StringBuilder parts = new StringBuilder("From: a@example.com\nSubject: Multe\n"
                + "Content-Type: multipart/mixed; boundary=p\n\n");
        for (int i = 0; i < 80; i++) {
            parts.append("--p\nContent-Type: text/plain\n\npartea ").append(i).append('\n');
        }
        parts.append("--p--\n");
        EmlAnalysis manyParts = analyzer.analyze(eml(parts.toString()));
        assertTrue(limitationCodes(manyParts).contains("MIME_PARTS_LIMIT"));

        StringBuilder html = new StringBuilder("From: a@example.com\nSubject: Linkuri\nContent-Type: text/html\n\n");
        for (int i = 0; i < 150; i++) {
            html.append("<a href=\"http://h").append(i).append(".example.com/\">x</a>\n");
        }
        EmlAnalysis manyLinks = analyzer.analyze(eml(html.toString()));
        assertEquals(EmlAnalyzer.MAX_LINKS, manyLinks.links().size());
        assertEquals(EmlAnalyzer.MAX_CLUES_PER_CODE,
                manyLinks.clues().stream().filter(c -> c.code().equals("LINK_NON_HTTPS")).count());
        assertTrue(limitationCodes(manyLinks).containsAll(List.of("LINKS_LIMIT", "CLUES_LIMIT")));
    }

    // ------------------------------------------------------------------ 7

    @Test
    void hostileHtmlIsNeverInterpretedOrReturned() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                From: <a@example.com>
                Subject: <b>Salut</b>
                Content-Type: text/html; charset=utf-8

                <html><head><script>alert('xss');document.location='http://script.example.invalid/'</script>
                <style>body{background:url(http://style.example.invalid/)}</style></head>
                <body><img src=x onerror="alert(1)"><!-- <a href="http://comment.example.invalid/">c</a> -->
                <a href="http://evil.example.invalid/steal" onclick="steal()"><b>example-bank.test</b></a>
                <a href="javascript:alert(document.cookie)">Click</a>
                <a href=&#104;ttps://enc.example.invalid/>enc</a>
                <A HREF='HTTPS://Upper.Example.Invalid/'>upper</A>
                <a href="https://broken.example.invalid
                <p>text <a
                """));

        assertEquals(List.of(
                new EmlLink("example-bank[.]test", "evil[.]example[.]invalid", false, true, false, false),
                new EmlLink(null, "enc[.]example[.]invalid", true, false, false, false),
                new EmlLink(null, "upper[.]example[.]invalid", true, false, false, false)), a.links());
        assertEquals(List.of(
                "high|LINK_DISPLAY_MISMATCH|example-bank[.]test → evil[.]example[.]invalid",
                "low|LINK_NON_HTTPS|hxxp://evil[.]example[.]invalid",
                "low|NO_AUTH_INFO|spf, dkim, dmarc: —"), summary(a));
        assertEquals("<b>Salut</b>", a.headers().subject(), "subiectul ramane text simplu");

        String all = a.toString();
        for (String forbidden : List.of("<script", "alert", "onerror", "onclick", "javascript", "document.",
                "http://", "https://", "HTTPS://", "evil.example", "script.example", "style.example", "comment.example",
                "<img", "<a ")) {
            assertFalse(all.contains(forbidden), forbidden + " in " + all);
        }
    }

    // ------------------------------------------------------------------ 8

    private EmlParseException.Code failure(byte[] input) {
        return assertThrows(EmlParseException.class, () -> analyzer.analyze(input)).code();
    }

    @Test
    void unusableFilesGiveControlledErrors() {
        assertEquals(EmlParseException.Code.EML_EMPTY, failure(new byte[0]));
        assertEquals(EmlParseException.Code.EML_EMPTY, failure(null));
        assertEquals(EmlParseException.Code.EML_EMPTY, failure(" \r\n\t\n".getBytes(StandardCharsets.US_ASCII)));

        assertEquals(EmlParseException.Code.EML_INVALID,
                failure("Lista de cumpărături:\nlapte\npâine\n".getBytes(StandardCharsets.UTF_8)));
        assertEquals(EmlParseException.Code.EML_INVALID,
                failure("Note: nu este un e-mail\nalt rand\n".getBytes(StandardCharsets.UTF_8)));
        assertEquals(EmlParseException.Code.EML_INVALID,
                failure("<?xml version=\"1.0\"?><nmaprun></nmaprun>".getBytes(StandardCharsets.UTF_8)));

        byte[] binary = new byte[4096];
        new Random(42).nextBytes(binary);
        assertEquals(EmlParseException.Code.EML_INVALID, failure(binary));
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0, 0, 13, 'I', 'H', 'D', 'R'};
        assertEquals(EmlParseException.Code.EML_INVALID, failure(png));
        assertEquals(EmlParseException.Code.EML_INVALID,
                failure("From: a@example.com\nSubject: x\u0000y\n\nz".getBytes(StandardCharsets.UTF_8)));
    }

    private static byte[] padded(int totalBytes) {
        byte[] head = eml("From: a@example.com\nSubject: Mare\nContent-Type: text/plain\n\n");
        byte[] out = new byte[totalBytes];
        System.arraycopy(head, 0, out, 0, head.length);
        java.util.Arrays.fill(out, head.length, totalBytes, (byte) 'a');
        return out;
    }

    @Test
    void sizeLimitIsExactlyOneMebibyte() throws Exception {
        assertEquals(EmlParseException.Code.EML_TOO_LARGE, failure(padded(EmlAnalyzer.MAX_EML_BYTES + 1)));
        EmlParseException viaStream = assertThrows(EmlParseException.class,
                () -> analyzer.analyze(new ByteArrayInputStream(padded(2 * EmlAnalyzer.MAX_EML_BYTES))));
        assertEquals(EmlParseException.Code.EML_TOO_LARGE, viaStream.code());

        EmlAnalysis atLimit = analyzer.analyze(padded(EmlAnalyzer.MAX_EML_BYTES));
        assertEquals("Mare", atLimit.headers().subject());
    }

    private static String headers(int count) {
        StringBuilder sb = new StringBuilder("From: a@example.com\n");
        for (int i = 1; i < count; i++) {
            sb.append("X-Test-").append(i).append(": v\n");
        }
        return sb.append("\ncorp\n").toString();
    }

    @Test
    void tooManyHeadersIsInvalid() throws Exception {
        assertEquals(EmlParseException.Code.EML_INVALID, failure(eml(headers(EmlAnalyzer.MAX_HEADERS + 1))));
        assertEquals("a***@example.com", analyzer.analyze(eml(headers(EmlAnalyzer.MAX_HEADERS))).headers().from().masked());
    }

    @Test
    void longAndControlTextIsCleanedAndLimited() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("From: a@example.com\nSubject: A\u0007B​C‮ " + "z".repeat(5000)
                + "\n\nx\n"));
        String subject = a.headers().subject();
        assertTrue(subject.startsWith("ABC z"), subject);
        assertEquals(EmlAnalyzer.MAX_FIELD_LENGTH, subject.codePointCount(0, subject.length()));
        assertTrue(subject.endsWith("…"));
    }

    @Test
    void subjectNeverContainsFullUrlsOrAddresses() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                From: a@example.com
                Subject: Resetează parola: https://login.example.invalid/reset?t=1 sau scrie la Suport@Example.invalid
                Content-Type: text/plain

                x
                """));
        assertEquals("Resetează parola: hxxps://login[.]example[.]invalid sau scrie la S***@example.invalid",
                a.headers().subject());
    }

    @Test
    void pressureLanguageMatchesWholeWordsWithoutDiacritics() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                From: a@example.com
                Subject: Informare
                Content-Type: text/plain

                CONTUL TAU VA FI BLOCAT. Mesaje urgente nu exista.
                """));
        assertEquals(List.of("medium|PRESSURE_LANGUAGE|contul tău va fi blocat", "low|NO_AUTH_INFO|spf, dkim, dmarc: —"),
                summary(a));
    }

    @Test
    void receivedSpfAndUnverifiedDkimSignature() throws Exception {
        EmlAnalysis a = analyzer.analyze(eml("""
                Received-SPF: Fail (mx.example.org: domain of example.com does not designate 192.0.2.1)
                DKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=sel; b=AAAA
                From: a@example.com
                Subject: x

                y
                """));
        assertEquals(new EmlAuthentication(EmlAuthStatus.FAIL, EmlAuthStatus.SIGNED_UNVERIFIED,
                EmlAuthStatus.NOT_AVAILABLE), a.authentication());
        assertEquals(List.of("medium|SPF_FAIL|spf=fail"), summary(a), "exista un rezultat SPF: fara NO_AUTH_INFO");
        assertTrue(limitationCodes(a).contains("DKIM_NOT_VERIFIED"));
    }

    // ------------------------------------------------------------------ 9

    @Test
    void sameInputGivesExactlyTheSameOutput() throws Exception {
        byte[] input = eml(PHISHING);
        EmlAnalysis first = new EmlAnalyzer().analyze(input);
        EmlAnalysis second = new EmlAnalyzer().analyze(input.clone());
        assertNotSame(first, second);
        assertEquals(first, second);
        assertEquals(first.toString(), second.toString());

        List<EmlClue> sorted = new ArrayList<>(first.clues());
        sorted.sort(EmlClue.ORDER);
        assertEquals(sorted, first.clues());
        assertThrows(UnsupportedOperationException.class, () -> first.clues().add(first.clues().get(0)));

        // LF in loc de CRLF: acelasi rezultat
        assertEquals(first, analyzer.analyze(PHISHING.getBytes(StandardCharsets.UTF_8)));
    }

    // ------------------------------------------------------------------ 10

    /** Codul analizei nu are acces la retea, DNS, procese sau disc (verificare statica a surselor). */
    @Test
    void emlPackageHasNoNetworkFileOrProcessAccess() throws IOException {
        Path dir = Path.of("src", "main", "java", "ro", "cyberquest", "engine", "eml");
        List<Path> sources;
        try (Stream<Path> files = Files.list(dir)) {
            sources = files.filter(p -> p.toString().endsWith(".java")).sorted().toList();
        }
        assertTrue(sources.size() >= 10, sources.toString());
        for (Path source : sources) {
            String code = Files.readString(source, StandardCharsets.UTF_8);
            for (String forbidden : List.of("java.net", "javax.net", "java.nio.file", "java.io.File", "InetAddress",
                    "Socket", "URLConnection", "HttpClient", "ProcessBuilder", "Runtime.getRuntime", "System.exit")) {
                assertFalse(code.contains(forbidden), source + " contine " + forbidden);
            }
        }
    }
}
