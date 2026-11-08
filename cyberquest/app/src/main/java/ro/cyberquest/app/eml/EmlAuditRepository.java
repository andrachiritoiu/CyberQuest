package ro.cyberquest.app.eml;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Tabela eml_audit_events (C12). Separata de audit_events, unde scan_id este NOT NULL.
 * Se goleste la DELETE /api/history (ScanRepository.deleteAll).
 */
@Repository
public class EmlAuditRepository {

    public static final String STEP_ANALYZED = "EML_ANALYZED";

    public record Event(long id, String step, String ts, String detailJson) {
    }

    private final JdbcTemplate jdbc;

    public EmlAuditRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void insert(String step, String ts, String detailJson) {
        jdbc.update("INSERT INTO eml_audit_events (step, ts, detail_json) VALUES (?, ?, ?)", step, ts, detailJson);
    }

    public List<Event> list() {
        return jdbc.query("SELECT id, step, ts, detail_json FROM eml_audit_events ORDER BY id",
                (rs, i) -> new Event(rs.getLong("id"), rs.getString("step"), rs.getString("ts"),
                        rs.getString("detail_json")));
    }
}
