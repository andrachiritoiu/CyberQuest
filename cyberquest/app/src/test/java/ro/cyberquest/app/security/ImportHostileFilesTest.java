package ro.cyberquest.app.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import ro.cyberquest.app.history.ScanRepository;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static ro.cyberquest.app.security.SecurityTestSupport.assertCleanError;
import static ro.cyberquest.app.security.SecurityTestSupport.assertSuccessfulImport;
import static ro.cyberquest.app.security.SecurityTestSupport.body;
import static ro.cyberquest.app.security.SecurityTestSupport.realNmapXml;
import static ro.cyberquest.app.security.SecurityTestSupport.scanCount;
import static ro.cyberquest.app.security.SecurityTestSupport.upload;

/**
 * A8 – Grupa 1: import de fisiere ostile prin POST /api/scans/import.
 * Fiecare refuz: cod HTTP corect, error_code, mesaje RO/EN, fara detalii interne, nicio scanare salvata,
 * iar un import valid ulterior merge normal.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ImportHostileFilesTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    ScanRepository scans;

    @Autowired
    JdbcTemplate jdbc;

    @TempDir
    Path tmp;

    @BeforeEach
    void clean() {
        scans.deleteAll();
    }

    /** Refuz controlat + nimic salvat + importul valid urmator merge. */
    private void assertRefused(String name, byte[] content, int status, String code) throws Exception {
        int before = scanCount(mvc, mapper);
        MvcResult r = upload(mvc, name, content);
        assertCleanError(mapper, r, status, code);
        assertEquals(before, scanCount(mvc, mapper), "un fisier refuzat nu are voie sa fie salvat: " + name);
        assertSuccessfulImport(mvc, realNmapXml());
    }

    private static byte[] utf8(String s) {
        return s.getBytes(StandardCharsets.UTF_8);
    }

    private static String nmapWithHostname(String doctype, String hostnameValue) {
        return "<?xml version=\"1.0\"?>\n" + doctype + "\n<nmaprun scanner=\"nmap\">\n<host>\n"
                + "<address addr=\"192.168.1.5\" addrtype=\"ipv4\"/>\n"
                + "<hostnames><hostname name=\"" + hostnameValue + "\"/></hostnames>\n"
                + "<ports><port protocol=\"tcp\" portid=\"23\"><state state=\"open\"/><service name=\"telnet\"/></port></ports>\n"
                + "</host>\n</nmaprun>\n";
    }

    // --- 1. Entitati externe (XXE) ---------------------------------------------------------------

    @Test
    void externalEntityWindowsPathIsRefused() throws Exception {
        String xml = nmapWithHostname("<!DOCTYPE nmaprun [<!ENTITY xxe SYSTEM \"file:///C:/Windows/win.ini\">]>", "&xxe;");
        assertRefused("xxe-win.xml", utf8(xml), 422, "PARSE_ERROR");
    }

    @Test
    void externalEntityLinuxPathIsRefused() throws Exception {
        String xml = nmapWithHostname("<!DOCTYPE nmaprun [<!ENTITY xxe SYSTEM \"file:///etc/passwd\">]>", "&xxe;");
        MvcResult r = upload(mvc, "xxe-linux.xml", utf8(xml));
        assertCleanError(mapper, r, 422, "PARSE_ERROR");
        assertFalse(body(r).contains("root:"), "continutul /etc/passwd nu are voie sa apara");
        assertEquals(0, scanCount(mvc, mapper));
    }

    @Test
    void externalEntityContentNeverAppearsAnywhere() throws Exception {
        // Fisier local cu un marcaj unic: daca parser-ul ar rezolva entitatea, marcajul ar ajunge in raspuns sau in DB.
        Path secret = tmp.resolve("secret.txt");
        String canary = "CANARY-" + System.nanoTime();
        Files.writeString(secret, canary, StandardCharsets.UTF_8);
        String uri = secret.toUri().toString();
        for (String doctype : new String[]{
                "<!DOCTYPE nmaprun [<!ENTITY xxe SYSTEM \"" + uri + "\">]>",
                "<!DOCTYPE nmaprun [<!ENTITY % p SYSTEM \"" + uri + "\"> %p;]>",
                "<!DOCTYPE nmaprun SYSTEM \"" + uri + "\">"}) {
            MvcResult r = upload(mvc, "xxe.xml", utf8(nmapWithHostname(doctype, "&xxe;")));
            assertCleanError(mapper, r, 422, "PARSE_ERROR");
            assertFalse(body(r).contains(canary), doctype);
        }
        Integer inDb = jdbc.queryForObject(
                "SELECT COUNT(*) FROM scans WHERE raw_xml LIKE ? OR result_json LIKE ?", Integer.class,
                "%" + canary + "%", "%" + canary + "%");
        assertEquals(0, inDb);
        assertEquals(0, scanCount(mvc, mapper));
        assertSuccessfulImport(mvc, realNmapXml());
    }

    // --- 2. Billion laughs -----------------------------------------------------------------------

    @Test
    void billionLaughsIsRefusedQuickly() {
        StringBuilder doctype = new StringBuilder("<!DOCTYPE nmaprun [<!ENTITY lol0 \"lol\">");
        for (int i = 1; i <= 9; i++) {
            doctype.append("<!ENTITY lol").append(i).append(" \"");
            doctype.append(("&lol" + (i - 1) + ";").repeat(10)).append("\">");
        }
        doctype.append("]>");
        byte[] xml = utf8(nmapWithHostname(doctype.toString(), "&lol9;"));
        assertTimeoutPreemptively(Duration.ofSeconds(5), () -> assertRefused("lol.xml", xml, 422, "PARSE_ERROR"));
    }

    // --- 3. XML corupt ---------------------------------------------------------------------------

    @Test
    void corruptXmlIs422() throws Exception {
        assertRefused("broken.xml", utf8("<?xml version=\"1.0\"?><nmaprun><host><address addr=\"1.2.3.4\""), 422, "PARSE_ERROR");
        assertRefused("unclosed.xml", utf8("<?xml version=\"1.0\"?><nmaprun><host></nmaprun>"), 422, "PARSE_ERROR");
    }

    // --- 4. Fisiere goale / non-nmap -------------------------------------------------------------

    @Test
    void emptyWhitespaceTextAndNonNmapFilesAreRefused() throws Exception {
        assertRefused("empty.xml", new byte[0], 422, "PARSE_ERROR");
        assertRefused("spaces.xml", utf8("   \n\t  \r\n "), 422, "PARSE_ERROR");
        assertRefused("notes.txt", utf8("this is just some text, not XML at all"), 422, "PARSE_ERROR");
        assertRefused("page.xml", utf8("<?xml version=\"1.0\"?><html><body>hello</body></html>"), 422, "PARSE_ERROR");
    }

    // --- 5. Peste 10 MB --------------------------------------------------------------------------

    @Test
    void fileOver10MbIs413() throws Exception {
        byte[] big = new byte[10 * 1024 * 1024 + 1];
        java.util.Arrays.fill(big, (byte) ' ');
        assertRefused("big.xml", big, 413, "FILE_TOO_LARGE");
    }

    // --- 6. Nume de fisier ostile ----------------------------------------------------------------

    @Test
    void hostileFileNamesAreSanitized() throws Exception {
        byte[] xml = realNmapXml();
        Path outside = Path.of("..", "..", "x.xml").toAbsolutePath().normalize();
        boolean existedBefore = Files.exists(outside);

        String[][] cases = {
                {"../../x.xml", "x.xml"},
                {"..\\..\\evil.xml", "evil.xml"},
                {"C:\\Windows\\System32\\x.xml", "x.xml"},
                {"/etc/cron.d/x.xml", "x.xml"},
                {"a\u0000b\u001bc\u0007.xml", "abc.xml"},
        };
        for (String[] c : cases) {
            MvcResult r = upload(mvc, c[0], xml);
            assertEquals(201, r.getResponse().getStatus(), body(r));
            assertEquals(c[1], mapper.readTree(body(r)).get("file").asText(), "nume: " + c[0]);
        }

        MvcResult longName = upload(mvc, "a".repeat(5000) + ".xml", xml);
        assertEquals(201, longName.getResponse().getStatus());
        assertTrue(mapper.readTree(body(longName)).get("file").asText().length() <= 128);

        // Niciun nume salvat in istoric nu contine cai, ".." sau caractere de control.
        for (var s : mapper.readTree(body(mvc.perform(
                org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/scans")).andReturn()))) {
            String file = s.get("file").asText();
            assertFalse(file.contains("/") || file.contains("\\") || file.contains(".."), file);
            assertFalse(file.chars().anyMatch(Character::isISOControl), file);
        }
        assertEquals(existedBefore, Files.exists(outside), "nu se scrie niciun fisier in afara folderului aplicatiei");
    }

    @Test
    void dotDotOnlyFileNameIsNotStoredAsPath() throws Exception {
        for (String name : new String[]{"..", "../..", "....//"}) {
            MvcResult r = upload(mvc, name, realNmapXml());
            assertEquals(201, r.getResponse().getStatus(), body(r));
            String stored = mapper.readTree(body(r)).get("file").asText();
            assertFalse(stored.contains(".."), "nume salvat pentru '" + name + "': " + stored);
        }
    }

    // --- 7. DOCTYPE normal din nmap real ---------------------------------------------------------

    @Test
    void realNmapDoctypeIsAccepted() throws Exception {
        byte[] xml = realNmapXml();
        assertTrue(new String(xml, StandardCharsets.UTF_8).contains("<!DOCTYPE nmaprun>"));
        MvcResult r = upload(mvc, "before.xml", xml);
        assertEquals(201, r.getResponse().getStatus(), body(r));
        assertTrue(mapper.readTree(body(r)).get("findings").size() > 0);
    }
}
