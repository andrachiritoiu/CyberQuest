package ro.cyberquest.app.history;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import ro.cyberquest.app.eml.EmlService;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * ScanRepository.deleteAll(): toate DELETE-urile intr-o tranzactie, VACUUM separat dupa commit.
 * Eroarea din mijloc se injecteaza cu un trigger SQLite pe eml_audit_events (al treilea DELETE din patru),
 * deci notifications si audit_events au fost deja sterse in tranzactie cand apare eroarea.
 */
@SpringBootTest
class DeleteAllTransactionTest {

    private static final List<String> TABLES = List.of("notifications", "audit_events", "eml_audit_events", "scans",
            "devices", "ports", "findings");

    @Autowired
    ScanRepository scans;

    @Autowired
    ImportService importer;

    @Autowired
    EmlService eml;

    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void fill() throws Exception {
        scans.deleteAll();
        importer.importXml("lab-small.xml", new ClassPathResource("xml/lab-small.xml").getContentAsByteArray());
        eml.analyze("From: a@example.com\r\nSubject: Test\r\n\r\ncorp\r\n".getBytes(StandardCharsets.UTF_8));
    }

    private Map<String, Integer> counts() {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String table : TABLES) {
            counts.put(table, jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Integer.class));
        }
        return counts;
    }

    @Test
    void failureInTheMiddleDeletesNothing() {
        Map<String, Integer> before = counts();
        before.forEach((table, n) -> assertTrue(n > 0, table + " trebuie sa aiba randuri inainte de test"));

        jdbc.execute("CREATE TRIGGER test_block_eml_delete BEFORE DELETE ON eml_audit_events "
                + "BEGIN SELECT RAISE(ABORT, 'eroare injectata de test'); END");
        try {
            assertThrows(DataAccessException.class, () -> scans.deleteAll());
        } finally {
            jdbc.execute("DROP TRIGGER IF EXISTS test_block_eml_delete");
        }

        assertEquals(before, counts(), "rollback: notifications si audit_events nu au voie sa fie sterse");
    }

    @Test
    void normalCaseDeletesEverythingThenVacuums() throws Exception {
        scans.deleteAll(); // VACUUM ar esua ("cannot VACUUM from within a transaction") daca ar rula in tranzactie

        counts().forEach((table, n) -> assertEquals(0, n, table));
        // conexiunea a revenit la autocommit: o scriere noua merge si se vede imediat
        importer.importXml("lab-small.xml", new ClassPathResource("xml/lab-small.xml").getContentAsByteArray());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM scans", Integer.class));
    }
}
