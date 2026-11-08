package ro.cyberquest.app.history;

import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.analysis.EngineAdapter;
import ro.cyberquest.app.analysis.EngineAdapter.Analysis;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.diff.DiffService;
import ro.cyberquest.app.diff.ScanDiff;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.ScanData;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.notifications.NotificationService;
import ro.cyberquest.app.trace.EvidenceLocator;
import ro.cyberquest.app.trace.TraceService;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.Map;
import java.util.Optional;
import java.util.TreeSet;

/**
 * Fluxul comun pentru import (C3) si scanarea live (C8):
 * analiza (motorul lui B) -> linia din XML pentru fiecare finding -> salvare -> notificari (C6)
 * -> cele 6 etape Scan Trace (C7).
 * Un fisier importat stricat nu se salveaza; o scanare live cu XML stricat devine "failed".
 */
@Service
public class ImportService {

    private static final Logger log = LoggerFactory.getLogger(ImportService.class);

    private final EngineAdapter engine;
    private final ScanRepository scans;
    private final NotificationService notifications;
    private final TraceService trace;

    public ImportService(EngineAdapter engine, ScanRepository scans, NotificationService notifications,
                         TraceService trace) {
        this.engine = engine;
        this.scans = scans;
        this.notifications = notifications;
        this.trace = trace;
    }

    /** Import offline: fisier invalid -> 422 si nimic salvat. */
    public ScanRecord importXml(String fileName, byte[] xml) {
        if (xml.length > NmapXmlParser.MAX_XML_BYTES) {
            throw fileTooLarge();
        }
        Instant start = Instant.now();
        Analysis analysis;
        try {
            analysis = engine.analyzeTimed(fileName, xml);
        } catch (NmapParseException e) {
            // Mesajul tehnic ramane in log; utilizatorul primeste un text clar, fara detalii interne.
            log.info("Import refuzat ({}): {}", fileName, e.getMessage());
            throw parseError();
        }
        long id = scans.create(ScanRecord.SOURCE_IMPORT, fileName, analysis.data().network());
        Map<String, Object> startDetail = new LinkedHashMap<>();
        startDetail.put("source", ScanRecord.SOURCE_IMPORT);
        startDetail.put("file", fileName);
        finish(id, start, startDetail, xml, analysis);
        return scans.findById(id).orElseThrow();
    }

    /**
     * Scanare live (C8): randul exista deja cu status "running". La final devine "done" sau "failed".
     */
    public void completeLive(long scanId, String fileName, byte[] xml, Instant start, String target) {
        completeLive(scanId, fileName, xml, start, target, null);
    }

    /**
     * @param discovery rezumatul etapei de descoperire ARP (contoare si avertismente, fara adrese), pus in pasul
     *                  "start" al trace-ului (GET /api/scans/{id}/trace); null = fara descoperire
     */
    public void completeLive(long scanId, String fileName, byte[] xml, Instant start, String target,
                             Map<String, Object> discovery) {
        Map<String, Object> startDetail = new LinkedHashMap<>();
        startDetail.put("source", ScanRecord.SOURCE_LIVE);
        startDetail.put("target", target);
        startDetail.put("file", fileName);
        if (discovery != null) {
            startDetail.put("discovery", discovery);
        }
        Analysis analysis;
        try {
            analysis = engine.analyzeTimed(fileName, xml);
        } catch (NmapParseException e) {
            log.warn("Scanarea live {} a produs XML invalid: {}", scanId, e.getMessage());
            trace.record(scanId, "start", start, startDetail);
            scans.fail(scanId, "PARSE_ERROR");
            return;
        }
        finish(scanId, start, startDetail, xml, analysis);
    }

    /**
     * Un MAC complet (AA:BB:CC:DD:EE:FF sau AA-BB-CC-DD-EE-FF) devine AA:BB:CC:xx:xx:xx.
     * Fara potrivire in interiorul unei adrese IPv6: inainte si dupa MAC nu are voie sa fie hex, ':' sau '-'.
     */
    private static final Pattern FULL_MAC = Pattern.compile(
            "(?<![0-9A-Fa-f:-])([0-9A-Fa-f]{2})[:-]([0-9A-Fa-f]{2})[:-]([0-9A-Fa-f]{2})"
                    + "[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}[:-][0-9A-Fa-f]{2}(?![0-9A-Fa-f:-])");

    /**
     * XML-ul pastrat pentru Scan Trace nu are voie sa contina MAC-uri complete ("nu stoca MAC complet nicaieri").
     * Inlocuirea nu schimba numarul de linii, deci liniile din trace raman corecte.
     */
    static String maskMacs(String xml) {
        Matcher m = FULL_MAC.matcher(xml);
        StringBuilder out = new StringBuilder(xml.length());
        while (m.find()) {
            String masked = (m.group(1) + ":" + m.group(2) + ":" + m.group(3)).toUpperCase(Locale.ROOT) + ":xx:xx:xx";
            m.appendReplacement(out, masked);
        }
        m.appendTail(out);
        return out.toString();
    }

    private void finish(long id, Instant start, Map<String, Object> startDetail, byte[] xml, Analysis analysis) {
        String raw = maskMacs(new String(xml, StandardCharsets.UTF_8));
        ScanData data = EvidenceLocator.withLines(analysis.data(), raw);
        try {
            scans.storeResult(id, data, raw); // statusul ramane "running" pana la final
            recordSteps(id, start, startDetail, xml, analysis, data);
            scans.markDone(id);               // abia acum UI-ul vede "done", cu trace si notificari complete
        } catch (RuntimeException e) {
            scans.fail(id, "INTERNAL_ERROR");
            throw e;
        }
    }

    private void recordSteps(long id, Instant start, Map<String, Object> startDetail, byte[] xml, Analysis analysis,
                             ScanData data) {
        trace.record(id, "start", start, startDetail);
        Map<String, Object> read = new LinkedHashMap<>();
        read.put("bytes", xml.length);
        read.put("hosts", analysis.hosts());
        read.put("open_ports", analysis.openPorts());
        trace.record(id, "xml_read", analysis.parsedAt(), read);

        TreeSet<String> codes = new TreeSet<>();
        int points = 0;
        for (FindingView f : data.findings()) {
            codes.add(f.code());
            points += f.points();
        }
        Map<String, Object> rules = new LinkedHashMap<>();
        rules.put("rules", 15);
        rules.put("findings", data.findings().size());
        rules.put("codes", codes);
        rules.put("located_in_xml", data.findings().stream().filter(f -> f.evidenceLine() != null).count());
        trace.record(id, "rules", analysis.rulesAt(), rules);

        Map<String, Object> score = new LinkedHashMap<>();
        score.put("formula", "max(0, 100 - sum(points))");
        score.put("points", points);
        score.put("network_score", data.networkScore());
        trace.record(id, "score", analysis.scoredAt(), score);

        ScanRecord saved = scans.findById(id).orElseThrow();
        Map<String, Object> history = new LinkedHashMap<>();
        Optional<ScanRecord> previous = notifications.previousComparable(saved);
        history.put("previous_scan_id", previous.map(ScanRecord::scanId).orElse(null));
        previous.ifPresent(prev -> {
            ScanDiff diff = DiffService.diff(prev, saved);
            history.put("score_delta", diff.scoreDelta());
            history.put("findings_resolved", diff.findingsResolved().size());
            history.put("findings_new", diff.findingsNew().size());
            history.put("devices_new", diff.devicesNew().size());
        });
        try {
            notifications.onScanCompleted(saved);
        } catch (RuntimeException e) {
            // Scanarea e deja salvata; o problema la notificari nu are voie sa strice importul.
            log.warn("Notificarile pentru scanarea {} nu au putut fi generate", id, e);
        }
        trace.record(id, "history_compared", Instant.now(), history);

        Map<String, Object> report = new LinkedHashMap<>();
        report.put("stored", true);
        report.put("most_dangerous_ip", data.mostDangerous() == null ? null : data.mostDangerous().ip());
        report.put("first_fix_code", data.firstFixCode());
        trace.record(id, "report", Instant.now(), report);
    }

    public static ApiException parseError() {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "PARSE_ERROR",
                "Fișierul nu este un rezultat nmap XML valid. Verifică că ai salvat scanarea cu opțiunea -oX.",
                "The file is not a valid nmap XML result. Make sure the scan was saved with the -oX option.");
    }

    public static ApiException fileTooLarge() {
        return new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                "Fișierul este prea mare. Limita este 10 MB.",
                "The file is too large. The limit is 10 MB.");
    }
}
