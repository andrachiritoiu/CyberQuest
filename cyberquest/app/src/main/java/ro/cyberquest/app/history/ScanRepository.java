package ro.cyberquest.app.history;

import com.cyberquest.engine.export.IpOrder;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanData;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.model.ScanSummary;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Types;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Istoricul scanarilor in SQLite. Doar SQL parametrizat (textul din fisiere este nesigur).
 *
 * <p>Ciclul de viata: {@link #create} (status running) -> {@link #complete} (done) sau {@link #fail} (failed).
 * Importul offline foloseste {@link #save}, care face ambele pasi intr-o tranzactie.
 */
@Repository
public class ScanRepository {

    private static final Pattern MASKED_MAC = Pattern.compile("^([0-9A-Fa-f]{2}:){3}xx:xx:xx$");
    private static final Pattern ANY_MAC = Pattern.compile("^([0-9A-Fa-f]{2})[:-]([0-9A-Fa-f]{2})[:-]([0-9A-Fa-f]{2})[:-].*$");

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final TransactionTemplate tx;

    public ScanRepository(JdbcTemplate jdbc, ObjectMapper mapper, PlatformTransactionManager transactions) {
        this.jdbc = jdbc;
        this.mapper = mapper;
        this.tx = new TransactionTemplate(transactions);
    }

    /** Import offline: creeaza si completeaza scanarea intr-o singura tranzactie. */
    @Transactional
    public long save(String source, ScanData data, String rawXml) {
        long id = create(source, data.file(), data.network());
        complete(id, data, rawXml);
        return id;
    }

    /** Scanare noua cu status "running" (ex. scanare live inainte sa termine nmap). */
    @Transactional
    public long create(String source, String file, String network) {
        KeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO scans (file, network, status, source, created_at) VALUES (?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, file);
            ps.setString(2, network);
            ps.setString(3, ScanRecord.RUNNING);
            ps.setString(4, source);
            ps.setString(5, now());
            return ps;
        }, keys);
        return keys.getKey().longValue();
    }

    /** Salveaza rezultatul complet al motorului si marcheaza scanarea "done". */
    @Transactional
    public void complete(long scanId, ScanData data, String rawXml) {
        storeResult(scanId, data, rawXml);
        markDone(scanId);
    }

    /**
     * Salveaza rezultatul fara sa schimbe statusul (ramane "running"), ca trace-ul si notificarile sa fie
     * scrise inainte ca UI-ul (polling) sa vada "done". Dupa aceea: {@link #markDone}.
     */
    @Transactional
    public void storeResult(long scanId, ScanData data, String rawXml) {
        ScanData safe = canonicalOrder(maskMacs(data));

        int updated = jdbc.update("""
                        UPDATE scans SET file = ?, network = ?, error = NULL, network_score = ?,
                               most_dangerous_ip = ?, first_fix_code = ?, raw_xml = ?, result_json = ?
                        WHERE id = ?""",
                safe.file(), safe.network(), safe.networkScore(),
                safe.mostDangerous() == null ? null : safe.mostDangerous().ip(),
                safe.firstFixCode(), rawXml, toJson(safe), scanId);
        if (updated != 1) {
            throw new IllegalArgumentException("Scanarea " + scanId + " nu exista");
        }

        // Daca se completeaza de doua ori, nu dublam randurile normalizate.
        jdbc.update("DELETE FROM devices WHERE scan_id = ?", scanId);
        jdbc.update("DELETE FROM findings WHERE scan_id = ?", scanId);

        for (DeviceView d : safe.devices()) {
            long deviceId = insertDevice(scanId, d);
            for (PortView p : d.ports()) {
                jdbc.update("""
                                INSERT INTO ports (device_id, port, protocol, state, service, product, version, title)
                                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                        deviceId, p.port(), p.protocol(), p.state(), p.service(), p.product(), p.version(), p.title());
            }
        }
        for (FindingView f : safe.findings()) {
            jdbc.update("""
                            INSERT INTO findings (scan_id, device_ip, code, port, protocol, severity, points,
                                                  evidence_id, evidence_line, evidence_json)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    scanId, f.ip(), f.code(), f.port(), f.protocol(), f.severity(), f.points(),
                    f.evidenceId(), f.evidenceLine(), f.evidence() == null ? null : toJson(f.evidence()));
        }
    }

    @Transactional
    public void markDone(long scanId) {
        jdbc.update("UPDATE scans SET status = ?, error = NULL WHERE id = ?", ScanRecord.DONE, scanId);
    }

    /** Marcheaza scanarea "failed" cu un cod de eroare (ex. PARSE_ERROR, NMAP_FAILED, INTERRUPTED). */
    @Transactional
    public void fail(long scanId, String errorCode) {
        jdbc.update("UPDATE scans SET status = ?, error = ? WHERE id = ?", ScanRecord.FAILED, errorCode, scanId);
    }

    /** La pornire: o scanare ramasa "running" a fost intrerupta de oprirea aplicatiei. */
    @Transactional
    public int failInterrupted() {
        return jdbc.update("UPDATE scans SET status = ?, error = ? WHERE status = ?",
                ScanRecord.FAILED, "INTERRUPTED", ScanRecord.RUNNING);
    }

    public Optional<ScanRecord> findById(long scanId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id, status, error, source, file, network, created_at, result_json
                FROM scans WHERE id = ?""", scanId);
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        Map<String, Object> r = rows.get(0);
        String json = (String) r.get("result_json");
        ScanData data = json == null
                ? new ScanData((String) r.get("file"), (String) r.get("network"), null, null, null, null, null)
                : fromJson(json);
        return Optional.of(new ScanRecord(
                ((Number) r.get("id")).longValue(),
                (String) r.get("status"),
                (String) r.get("error"),
                (String) r.get("source"),
                data.file(),
                data.network(),
                (String) r.get("created_at"),
                data.networkScore(),
                data.mostDangerous(),
                data.firstFixCode(),
                data.devices(),
                data.findings()));
    }

    /** Istoricul, cele mai noi primele. */
    public List<ScanSummary> list() {
        return jdbc.query("""
                        SELECT id, file, network_score, created_at, source, status
                        FROM scans ORDER BY id DESC""",
                (rs, i) -> new ScanSummary(
                        rs.getLong("id"),
                        rs.getString("file"),
                        nullableInt(rs, "network_score"),
                        rs.getString("created_at"),
                        rs.getString("source"),
                        rs.getString("status")));
    }

    /** Id-urile scanarilor "done" mai vechi decat scanId, cele mai noi primele (pentru notificari). */
    public List<Long> doneIdsBefore(long scanId, int limit) {
        return jdbc.queryForList("SELECT id FROM scans WHERE status = ? AND id < ? ORDER BY id DESC LIMIT ?",
                Long.class, ScanRecord.DONE, scanId, limit);
    }

    /** XML-ul original, pentru Scan Trace (C7). */
    public Optional<String> rawXml(long scanId) {
        List<String> rows = jdbc.queryForList("SELECT raw_xml FROM scans WHERE id = ?", String.class, scanId);
        return rows.isEmpty() ? Optional.empty() : Optional.ofNullable(rows.get(0));
    }

    /**
     * DELETE /api/history: sterge tot istoricul (nu si preferintele) si elibereaza spatiul pe disc.
     * Toate DELETE-urile sunt intr-o singura tranzactie: daca unul esueaza, nu se sterge nimic.
     * VACUUM ruleaza dupa commit, separat: SQLite nu permite VACUUM intr-o tranzactie. Nu se apeleaza
     * dintr-o tranzactie deja deschisa (altfel VACUUM esueaza).
     */
    public void deleteAll() {
        tx.executeWithoutResult(status -> {
            jdbc.update("DELETE FROM notifications");
            jdbc.update("DELETE FROM audit_events");
            jdbc.update("DELETE FROM eml_audit_events"); // C12: auditul analizelor .eml
            jdbc.update("DELETE FROM scans"); // devices, ports, findings: ON DELETE CASCADE
        });
        jdbc.execute("VACUUM");
    }

    private long insertDevice(long scanId, DeviceView d) {
        KeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement("""
                            INSERT INTO devices (scan_id, ip, hostname, vendor, mac_masked, device_type)
                            VALUES (?, ?, ?, ?, ?, ?)""",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, scanId);
            ps.setString(2, d.ip());
            setNullableString(ps, 3, d.hostname());
            setNullableString(ps, 4, d.vendor());
            setNullableString(ps, 5, d.macMasked());
            setNullableString(ps, 6, d.type());
            return ps;
        }, keys);
        return keys.getKey().longValue();
    }

    private static Integer nullableInt(java.sql.ResultSet rs, String column) throws java.sql.SQLException {
        int v = rs.getInt(column);
        return rs.wasNull() ? null : v;
    }

    private static void setNullableString(PreparedStatement ps, int i, String v) throws java.sql.SQLException {
        if (v == null) {
            ps.setNull(i, Types.VARCHAR);
        } else {
            ps.setString(i, v);
        }
    }

    /**
     * Aparare in adancime: parser-ul (B) mascheaza deja MAC-ul, dar nu salvam niciodata un MAC complet.
     * Orice valoare care nu e in forma AA:BB:CC:xx:xx:xx este mascata aici sau eliminata.
     */
    static ScanData maskMacs(ScanData data) {
        List<DeviceView> devices = new ArrayList<>(data.devices().size());
        for (DeviceView d : data.devices()) {
            devices.add(new DeviceView(d.ip(), maskMac(d.macMasked()), d.vendor(), d.hostname(), d.type(), d.ports()));
        }
        return new ScanData(data.file(), data.network(), data.networkScore(), data.mostDangerous(),
                data.firstFixCode(), devices, data.findings());
    }

    /**
     * Aceeasi ordine pe Windows si Ubuntu, in orice limba a sistemului:
     * dispozitive dupa IP numeric; porturi dupa (port, protocol); findings dupa (IP numeric, port, protocol, cod).
     * UI-ul poate re-sorta dupa risc; API-ul, raportul si testele vad mereu aceasta ordine.
     */
    static ScanData canonicalOrder(ScanData data) {
        Comparator<String> text = Comparator.nullsLast(Comparator.naturalOrder());
        Comparator<Integer> number = Comparator.nullsFirst(Comparator.naturalOrder());

        List<DeviceView> devices = new ArrayList<>(data.devices().size());
        for (DeviceView d : data.devices()) {
            List<PortView> ports = new ArrayList<>(d.ports());
            ports.sort(Comparator.comparingInt(PortView::port).thenComparing(PortView::protocol, text));
            devices.add(new DeviceView(d.ip(), d.macMasked(), d.vendor(), d.hostname(), d.type(), ports));
        }
        devices.sort(Comparator.comparing(DeviceView::ip, IpOrder.COMPARATOR));

        List<FindingView> findings = new ArrayList<>(data.findings());
        findings.sort(Comparator.comparing(FindingView::ip, IpOrder.COMPARATOR)
                .thenComparing(FindingView::port, number)
                .thenComparing(FindingView::protocol, text)
                .thenComparing(FindingView::code, text));

        return new ScanData(data.file(), data.network(), data.networkScore(), data.mostDangerous(),
                data.firstFixCode(), devices, findings);
    }

    static String maskMac(String mac) {
        if (mac == null || mac.isBlank()) {
            return null;
        }
        String m = mac.trim();
        if (MASKED_MAC.matcher(m).matches()) {
            return m.substring(0, 8).toUpperCase(Locale.ROOT) + ":xx:xx:xx";
        }
        var matcher = ANY_MAC.matcher(m);
        if (matcher.matches()) {
            return (matcher.group(1) + ":" + matcher.group(2) + ":" + matcher.group(3)).toUpperCase(Locale.ROOT)
                    + ":xx:xx:xx";
        }
        return null; // format necunoscut: mai bine nimic decat un identificator complet
    }

    private static String now() {
        return Instant.now().truncatedTo(ChronoUnit.MILLIS).toString();
    }

    private String toJson(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Nu pot serializa rezultatul scanarii", e);
        }
    }

    private ScanData fromJson(String json) {
        try {
            return mapper.readValue(json, ScanData.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("result_json corupt", e);
        }
    }
}
