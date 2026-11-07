package ro.cyberquest.app.report;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanData;
import ro.cyberquest.app.model.ScanRecord;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** C9: raportul PDF dupa contractul E8, verificat prin textul extras din PDF-ul generat. */
@SpringBootTest
@AutoConfigureMockMvc
class ReportApiTest {

    private static final List<String> TITLES_RO = List.of("Rezumat executiv", "Domeniul și metodologia scanării",
            "Constatări de securitate detectate", "Analiza riscurilor", "Acțiuni de remediere recomandate",
            "Limitări și precizări privind conformitatea");
    private static final List<String> TITLES_EN = List.of("Executive Summary", "Scan Scope & Methodology",
            "Detected Security Findings", "Risk Analysis", "Recommended Remediation Actions",
            "Limitations & Compliance Disclaimer");

    @Autowired
    MockMvc mvc;

    @Autowired
    ScanRepository scans;

    @Autowired
    ReportContent content;

    @Autowired
    ObjectMapper mapper;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    private long importXml(String name) throws Exception {
        byte[] xml = new ClassPathResource("xml/" + name).getContentAsByteArray();
        String body = mvc.perform(multipart("/api/scans/import")
                        .file(new MockMultipartFile("file", name, "text/xml", xml))
                        .header("X-CyberQuest-Confirm", "1"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return mapper.readTree(body).get("scan_id").asLong();
    }

    /** Textul PDF-ului, cu spatiile normalizate (extragerea poate rupe randurile altfel decat sursa). */
    private String pdfText(long id, String lang) throws Exception {
        MvcResult r = mvc.perform(get("/api/reports/" + id).param("lang", lang))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .contentTypeCompatibleWith(org.springframework.http.MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.containsString("cyberquest-scan-" + id + "-" + lang + ".pdf")))
                .andReturn();
        byte[] bytes = r.getResponse().getContentAsByteArray();
        assertEquals("%PDF", new String(bytes, 0, 4, StandardCharsets.US_ASCII));
        PdfReader reader = new PdfReader(bytes);
        try {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            StringBuilder sb = new StringBuilder();
            for (int p = 1; p <= reader.getNumberOfPages(); p++) {
                sb.append(extractor.getTextFromPage(p)).append(' ');
            }
            return norm(sb.toString());
        } finally {
            reader.close();
        }
    }

    private static String norm(String s) {
        return s.replaceAll("\\s+", " ").trim();
    }

    private static void assertInOrder(String text, List<String> parts) {
        int at = -1;
        for (String p : parts) {
            int i = text.indexOf(norm(p), at + 1);
            assertTrue(i > at, "lipseste sau nu e in ordine: " + p);
            at = i;
        }
    }

    @Test
    void completedScanRomanian() throws Exception {
        long id = importXml("lab-small.xml");
        String text = pdfText(id, "ro");

        assertInOrder(text, TITLES_RO);
        // valori din scanare, inclusiv diacritice si textul nesigur afisat ca text
        assertTrue(text.contains("Scor oficial salvat: 60"), text);
        assertTrue(text.contains("Dispozitive în rezultat: 2"), text);
        assertTrue(text.contains("Constatări ale motorului: 4"), text);
        for (String code : List.of("TELNET_OPEN", "HTTP_ADMIN_CLEARTEXT", "SMB_EXPOSED", "SSH_OPEN")) {
            assertTrue(text.contains(code), code);
        }
        // E8: domeniul raportului declara doar IP si porturi, nu hostname-ul
        assertFalse(text.contains("sufragerie"), "hostname-ul nu este o sursa declarata in E8");
        assertTrue(text.contains("Linia din XML"), text);
        // prioritatea vine din motor
        assertTrue(text.contains("192.168.1.1"), text);
        // avertismentul obligatoriu, exact, cu ambele paragrafe
        String disclaimer = content.load("ro").disclaimer();
        for (String para : disclaimer.split("\n\n")) {
            assertTrue(text.contains(norm(para)), "avertismentul lipseste: " + para);
        }
        assertFalse(text.contains("{{"), "niciun token brut in raport");
        assertFalse(text.contains("Executive Summary"), "o singura limba");
    }

    @Test
    void completedScanEnglish() throws Exception {
        long id = importXml("lab-small.xml");
        String text = pdfText(id, "en");
        assertInOrder(text, TITLES_EN);
        assertTrue(text.contains("Saved official score: 60") || text.contains("60"), text);
        for (String para : content.load("en").disclaimer().split("\n\n")) {
            assertTrue(text.contains(norm(para)), "disclaimer missing: " + para);
        }
        assertFalse(text.contains("Rezumat executiv"), "o singura limba");
        assertFalse(text.contains("{{"));
    }

    @Test
    void failedScanKeepsAllSectionsEmptyStatesAndDisclaimer() throws Exception {
        long id = scans.create(ScanRecord.SOURCE_LIVE, null, "192.168.1.0/24");
        scans.fail(id, "NMAP_FAILED");
        String text = pdfText(id, "ro");
        assertInOrder(text, TITLES_RO);
        assertTrue(text.contains("eșuată"), text);
        assertTrue(text.contains("NMAP_FAILED"), text);
        assertTrue(text.contains("Nu se poate determina din scanarea disponibilă"), text);
        assertFalse(text.contains("Scor oficial salvat"), "fara scor pentru o scanare esuata");
        for (String para : content.load("ro").disclaimer().split("\n\n")) {
            assertTrue(text.contains(norm(para)));
        }
    }

    @Test
    void zeroScoreIsShownAndEmptyFindingsUseNoFindingsText() throws Exception {
        long zero = scans.save(ScanRecord.SOURCE_IMPORT, new ScanData("zero.xml", null, 0, null, null,
                List.of(new DeviceView("10.0.0.5", null, null, null, null,
                        List.of(new PortView(23, "tcp", "open", "telnet", null, null, null, null)))),
                List.of(new FindingView("10.0.0.5", null, null, "UNKNOWN_DEVICE", "low", 5, "id-1", null, null))), null);
        String text = pdfText(zero, "ro");
        assertTrue(text.contains("Scor oficial salvat: 0"), "0 este o valoare, nu lipsa: " + text);
        assertTrue(text.contains("la nivel de dispozitiv"), "port null nu devine un port standard");

        long empty = scans.save(ScanRecord.SOURCE_IMPORT,
                new ScanData("empty.xml", null, 100, null, null, List.of(), List.of()), null);
        String emptyText = pdfText(empty, "ro");
        assertTrue(emptyText.contains("Motorul nu a înregistrat constatări"), emptyText);
        assertTrue(emptyText.contains("Recomandări generale"), emptyText);
    }

    @Test
    void untrustedTextIsPrintedAsPlainText() throws Exception {
        long id = scans.save(ScanRecord.SOURCE_IMPORT, new ScanData("x.xml", null, 80, null, null,
                List.of(new DeviceView("10.0.0.7", null, "Acme", null, null,
                        List.of(new PortView(23, "tcp", "open", "<script>alert(1)</script>", "<b>evil</b>", null, null, null)))),
                List.of(new FindingView("10.0.0.7", 23, "tcp", "TELNET_OPEN", "high", 20, "id-7", 3,
                        "state=open; service=<i>telnet</i>"))), null);
        // fara spatii: coloanele inguste ale tabelului rup textul pe mai multe randuri la extragere
        String text = pdfText(id, "en").replace(" ", "");
        assertTrue(text.contains("<script>alert(1)</script>"), text);
        assertTrue(text.contains("<b>evil</b>"), text);
        assertTrue(text.contains("service=<i>telnet</i>"), text);
    }

    @Test
    void reportOnlyContainsTheSelectedScan() throws Exception {
        long first = importXml("lab-small.xml");
        importXml("other-network.xml");
        String text = pdfText(first, "ro");
        assertFalse(text.contains("10.0.0.5"), "datele altei scanari nu au voie sa apara");
    }

    @Test
    void defaultLanguageComesFromPreferences() throws Exception {
        long id = importXml("lab-small.xml");
        MvcResult r = mvc.perform(get("/api/reports/" + id)).andExpect(status().isOk()).andReturn();
        assertTrue(r.getResponse().getHeader("Content-Disposition").contains("-ro.pdf"));
    }
}
