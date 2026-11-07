package ro.cyberquest.app.trace;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.history.AuditRepository;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.ScanRecord;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Scan Trace (C7): cele 6 etape salvate in audit_events si legatura fiecarui finding cu linia din XML.
 * Etape: start, xml_read, rules, score, history_compared, report.
 */
@Service
public class TraceService {

    public static final List<String> STEPS = List.of("start", "xml_read", "rules", "score", "history_compared", "report");

    public record Step(String step, String ts, JsonNode detail) {
    }

    public record TracedFinding(String evidenceId, String code, String ip, Integer port, String protocol,
                                Integer evidenceLine, String xmlExcerpt, String evidence) {
    }

    public record Trace(long scanId, String status, String file, List<Step> steps, List<TracedFinding> findings) {
    }

    private final AuditRepository audit;
    private final ScanRepository scans;
    private final ObjectMapper mapper;

    public TraceService(AuditRepository audit, ScanRepository scans, ObjectMapper mapper) {
        this.audit = audit;
        this.scans = scans;
        this.mapper = mapper;
    }

    public void record(long scanId, String step, Instant ts, Map<String, ?> detail) {
        audit.insert(scanId, step, ts.truncatedTo(ChronoUnit.MILLIS).toString(), toJson(detail));
    }

    public Trace trace(long scanId) {
        ScanRecord scan = scans.findById(scanId).orElseThrow(() -> ApiException.notFound("scanarea " + scanId));
        List<Step> steps = new ArrayList<>();
        for (AuditRepository.Event e : audit.list(scanId)) {
            steps.add(new Step(e.step(), e.ts(), fromJson(e.detailJson())));
        }
        EvidenceLocator xml = new EvidenceLocator(scans.rawXml(scanId).orElse(null));
        List<TracedFinding> findings = new ArrayList<>();
        for (FindingView f : scan.findings()) {
            findings.add(new TracedFinding(f.evidenceId(), f.code(), f.ip(), f.port(), f.protocol(),
                    f.evidenceLine(), xml.excerpt(f.evidenceLine()), f.evidence()));
        }
        return new Trace(scanId, scan.status(), scan.file(), steps, findings);
    }

    private String toJson(Map<String, ?> detail) {
        try {
            return mapper.writeValueAsString(detail);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Nu pot serializa detaliile de audit", e);
        }
    }

    private JsonNode fromJson(String json) {
        if (json == null) {
            return null;
        }
        try {
            return mapper.readTree(json);
        } catch (JsonProcessingException e) {
            return null;
        }
    }
}
