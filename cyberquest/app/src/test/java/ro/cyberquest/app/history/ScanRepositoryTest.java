package ro.cyberquest.app.history;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.MostDangerous;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanData;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.model.ScanSummary;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class ScanRepositoryTest {

    @Autowired
    ScanRepository repo;

    @Autowired
    JdbcTemplate jdbc;

    @BeforeEach
    void clean() {
        repo.deleteAll();
    }

    static ScanData sample() {
        DeviceView router = new DeviceView("192.168.1.1", "AA:BB:CC:xx:xx:xx", "TP-Link", "router.lan", "router",
                List.of(new PortView(23, "tcp", "open", "telnet", null, null, null, null),
                        new PortView(80, "tcp", "open", "http", "nginx", "1.18", "Admin Login", null)));
        DeviceView weird = new DeviceView("192.168.1.77", "11:22:33:xx:xx:xx", null,
                "<b>evil</b>'); DROP TABLE scans;--", "unknown", List.of());
        DeviceView pc = new DeviceView("192.168.1.30", "DD:EE:FF:xx:xx:xx", "Dell", "Router sufragerie ăîșțâ",
                "computer", List.of(new PortView(445, "tcp", "open", "microsoft-ds", null, null, null, null)));
        return new ScanData("V1.xml", "192.168.1.0/24", 60,
                new MostDangerous("192.168.1.1", "TELNET_OPEN"), "TELNET_OPEN",
                List.of(router, weird, pc),
                List.of(new FindingView("192.168.1.1", 23, "tcp", "TELNET_OPEN", "High", 20, "F-0001", 18, "23/tcp open telnet"),
                        new FindingView("192.168.1.1", 80, "tcp", "HTTP_ADMIN_CLEARTEXT", "Medium", 10, "F-0002", 24, null),
                        new FindingView("192.168.1.77", null, null, "UNKNOWN_DEVICE", "Low", 5, "F-0003", null, null)));
    }

    @Test
    void savedScanReadsBackIdentical() {
        ScanData data = sample();
        long id = repo.save(ScanRecord.SOURCE_IMPORT, data, "<nmaprun/>");

        ScanRecord r = repo.findById(id).orElseThrow();
        assertEquals(id, r.scanId());
        assertEquals(ScanRecord.DONE, r.status());
        assertNull(r.error());
        assertEquals(ScanRecord.SOURCE_IMPORT, r.source());
        assertEquals(data.file(), r.file());
        assertEquals(data.network(), r.network());
        assertEquals(data.networkScore(), r.networkScore());
        assertEquals(data.mostDangerous(), r.mostDangerous());
        assertEquals(data.firstFixCode(), r.firstFixCode());
        // Se salveaza in ordinea canonica (IP numeric, port, cod), nu in ordinea primita.
        ScanData ordered = ScanRepository.canonicalOrder(data);
        assertEquals(ordered.devices(), r.devices());
        assertEquals(ordered.findings(), r.findings());
        assertEquals(List.of("192.168.1.1", "192.168.1.30", "192.168.1.77"),
                r.devices().stream().map(DeviceView::ip).toList());
        assertFalse(r.createdAt().isBlank());
        assertEquals("<nmaprun/>", repo.rawXml(id).orElseThrow());
    }

    @Test
    void normalizedTablesAreFilled() {
        long id = repo.save(ScanRecord.SOURCE_IMPORT, sample(), null);
        assertEquals(3, count("SELECT COUNT(*) FROM devices WHERE scan_id = ?", id));
        assertEquals(3, count("SELECT COUNT(*) FROM ports p JOIN devices d ON p.device_id = d.id WHERE d.scan_id = ?", id));
        assertEquals(3, count("SELECT COUNT(*) FROM findings WHERE scan_id = ?", id));
        assertEquals("192.168.1.1", jdbc.queryForObject("SELECT most_dangerous_ip FROM scans WHERE id = ?", String.class, id));
        assertEquals(60, count("SELECT network_score FROM scans WHERE id = ?", id));
    }

    @Test
    void unknownIdIsEmpty() {
        assertTrue(repo.findById(12345).isEmpty());
        assertTrue(repo.rawXml(12345).isEmpty());
    }

    @Test
    void listIsNewestFirst() {
        long a = repo.save(ScanRecord.SOURCE_IMPORT, sample(), null);
        long b = repo.create(ScanRecord.SOURCE_LIVE, null, "192.168.1.0/24");
        List<ScanSummary> list = repo.list();
        assertEquals(2, list.size());
        assertEquals(b, list.get(0).scanId());
        assertEquals(ScanRecord.RUNNING, list.get(0).status());
        assertNull(list.get(0).networkScore());
        assertEquals(a, list.get(1).scanId());
        assertEquals(60, list.get(1).networkScore());
    }

    @Test
    void lifecycleRunningDoneFailed() {
        long id = repo.create(ScanRecord.SOURCE_LIVE, null, "192.168.1.0/24");
        ScanRecord running = repo.findById(id).orElseThrow();
        assertEquals(ScanRecord.RUNNING, running.status());
        assertTrue(running.devices().isEmpty());
        assertEquals("192.168.1.0/24", running.network());

        repo.complete(id, sample(), "<nmaprun/>");
        repo.complete(id, sample(), "<nmaprun/>"); // de doua ori: fara randuri dublate
        assertEquals(ScanRecord.DONE, repo.findById(id).orElseThrow().status());
        assertEquals(3, count("SELECT COUNT(*) FROM findings WHERE scan_id = ?", id));

        long other = repo.create(ScanRecord.SOURCE_LIVE, null, "192.168.1.0/24");
        repo.fail(other, "NMAP_FAILED");
        ScanRecord failed = repo.findById(other).orElseThrow();
        assertEquals(ScanRecord.FAILED, failed.status());
        assertEquals("NMAP_FAILED", failed.error());
    }

    @Test
    void interruptedScansBecomeFailedOnStartup() {
        long running = repo.create(ScanRecord.SOURCE_LIVE, null, "192.168.1.0/24");
        long done = repo.save(ScanRecord.SOURCE_IMPORT, sample(), null);
        assertEquals(1, repo.failInterrupted());
        assertEquals("INTERRUPTED", repo.findById(running).orElseThrow().error());
        assertEquals(ScanRecord.DONE, repo.findById(done).orElseThrow().status());
    }

    @Test
    void deleteAllCascades() {
        long id = repo.save(ScanRecord.SOURCE_IMPORT, sample(), null);
        jdbc.update("INSERT INTO audit_events (scan_id, step, ts) VALUES (?, 'start', 'x')", id);
        jdbc.update("INSERT INTO notifications (scan_id, event_type, subject_key, created_at) VALUES (?, 'NEW_DEVICE', 'k', 'x')", id);
        jdbc.update("INSERT INTO preferences (key, value) VALUES ('notification_threshold', '70')");

        repo.deleteAll();

        for (String table : List.of("scans", "devices", "ports", "findings", "audit_events", "notifications")) {
            assertEquals(0, count("SELECT COUNT(*) FROM " + table), table);
        }
        assertEquals(1, count("SELECT COUNT(*) FROM preferences"), "preferintele raman");
    }

    @Test
    void foreignKeysAndWalAreOn() {
        assertEquals(1, count("PRAGMA foreign_keys"));
        assertEquals("wal", jdbc.queryForObject("PRAGMA journal_mode", String.class).toLowerCase(java.util.Locale.ROOT));
    }

    @Test
    void fullMacIsNeverStored() {
        DeviceView leaky = new DeviceView("192.168.1.9", "a1-b2-c3-d4-e5-f6", null, null, "phone", List.of());
        DeviceView garbage = new DeviceView("192.168.1.10", "not-a-mac", null, null, "phone", List.of());
        ScanData data = new ScanData("x.xml", "192.168.1.0/24", 100, null, null, List.of(leaky, garbage), List.of());
        long id = repo.save(ScanRecord.SOURCE_IMPORT, data, null);

        List<DeviceView> devices = repo.findById(id).orElseThrow().devices();
        assertEquals("A1:B2:C3:xx:xx:xx", devices.get(0).macMasked());
        assertNull(devices.get(1).macMasked());
        String json = jdbc.queryForObject("SELECT result_json FROM scans WHERE id = ?", String.class, id);
        assertFalse(json.toLowerCase(java.util.Locale.ROOT).contains("d4"), json);
        assertEquals(0, count("SELECT COUNT(*) FROM devices WHERE mac_masked LIKE '%D4%'"));
    }

    @Test
    void maskMacFormats() {
        assertEquals("AA:BB:CC:xx:xx:xx", ScanRepository.maskMac("aa:bb:cc:xx:xx:xx"));
        assertEquals("AA:BB:CC:xx:xx:xx", ScanRepository.maskMac("AA:BB:CC:DD:EE:FF"));
        assertNull(ScanRepository.maskMac(""));
        assertNull(ScanRepository.maskMac(null));
    }

    private int count(String sql, Object... args) {
        Integer n = jdbc.queryForObject(sql, Integer.class, args);
        return n == null ? 0 : n;
    }
}
