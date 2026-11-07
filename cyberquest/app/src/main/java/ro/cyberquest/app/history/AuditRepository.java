package ro.cyberquest.app.history;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

/** Tabela audit_events: etapele Scan Trace (C7), in ordinea inregistrarii. */
@Repository
public class AuditRepository {

    public record Event(String step, String ts, String detailJson) {
    }

    private final JdbcTemplate jdbc;

    public AuditRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(long scanId, String step, String ts, String detailJson) {
        jdbc.update("INSERT INTO audit_events (scan_id, step, ts, detail_json) VALUES (?, ?, ?, ?)",
                scanId, step, ts, detailJson);
    }

    public List<Event> list(long scanId) {
        return jdbc.query("SELECT step, ts, detail_json FROM audit_events WHERE scan_id = ? ORDER BY id",
                (rs, i) -> new Event(rs.getString("step"), rs.getString("ts"), rs.getString("detail_json")),
                scanId);
    }
}
