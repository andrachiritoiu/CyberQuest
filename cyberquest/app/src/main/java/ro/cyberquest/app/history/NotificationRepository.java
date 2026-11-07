package ro.cyberquest.app.history;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/** Tabela notifications. Deduplicare prin UNIQUE(scan_id, event_type, subject_key) + INSERT OR IGNORE. */
@Repository
public class NotificationRepository {

    /** Un rand, impreuna cu scorul scanarii (pentru filtrul dupa prag). */
    public record Row(long id, long scanId, String eventType, String subjectKey, String severity, String category,
                      boolean read, String createdAt, Integer scanScore) {
    }

    private final JdbcTemplate jdbc;

    public NotificationRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** @return true daca s-a inserat, false daca exista deja (aceeasi scanare, acelasi eveniment) */
    public boolean insertIgnore(long scanId, String eventType, String subjectKey, String severity, String category) {
        return jdbc.update("""
                        INSERT OR IGNORE INTO notifications
                            (scan_id, event_type, subject_key, severity, category, read, created_at)
                        VALUES (?, ?, ?, ?, ?, 0, ?)""",
                scanId, eventType, subjectKey, severity, category,
                Instant.now().truncatedTo(ChronoUnit.MILLIS).toString()) == 1;
    }

    /** Cele mai noi primele. */
    public List<Row> list() {
        return jdbc.query("""
                        SELECT n.id, n.scan_id, n.event_type, n.subject_key, n.severity, n.category, n.read,
                               n.created_at, s.network_score
                        FROM notifications n LEFT JOIN scans s ON s.id = n.scan_id
                        ORDER BY n.id DESC""",
                (rs, i) -> {
                    int score = rs.getInt("network_score");
                    Integer scanScore = rs.wasNull() ? null : score;
                    return new Row(rs.getLong("id"), rs.getLong("scan_id"), rs.getString("event_type"),
                            rs.getString("subject_key"), rs.getString("severity"), rs.getString("category"),
                            rs.getInt("read") != 0, rs.getString("created_at"), scanScore);
                });
    }

    /** @return false daca notificarea nu exista */
    public boolean markRead(long id) {
        return jdbc.update("UPDATE notifications SET read = 1 WHERE id = ?", id) == 1;
    }

    public int countForScan(long scanId) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE scan_id = ?", Integer.class, scanId);
        return n == null ? 0 : n;
    }
}
