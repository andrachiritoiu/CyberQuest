package ro.cyberquest.app.assistant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.diff.DiffService;
import ro.cyberquest.app.diff.ScanDiff;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.history.AuditRepository;
import ro.cyberquest.app.model.ScanRecord;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Objects;

/**
 * Asistentul (FR-12): raspunde numai din dovezile scanarii selectate.
 *
 * <ol>
 *   <li>Valideaza cererea si limiteaza ritmul (per adresa, fereastra de 60 s).</li>
 *   <li>Construieste {@link EvidenceContext} din baza de date (+ diferenta fata de scanarea anterioara).</li>
 *   <li>Daca LLM-ul e disponibil, cere un raspuns si il verifica ({@link GroundingCheck}); altfel, sau la orice
 *       eroare ori verificare picata, raspunde din reguli interne ({@link FallbackProvider}).</li>
 * </ol>
 *
 * Findings, severitatile si scorul nu sunt niciodata modificate. Conversatia nu se stocheaza pe disc; in log
 * ajung doar metadate (scan_id, sursa, durata), nu intrebarea sau continutul scanarii.
 */
@Service
public class AssistantService {

    private static final Logger audit = LoggerFactory.getLogger("ro.cyberquest.app.assistant.audit");
    static final int MAX_QUESTION = 500;

    private record Window(long started, int requests) { }

    private final ScanRepository scans;
    private final DiffService diffs;
    private final AssistantProvider llm;
    private final FallbackProvider fallback;
    private final int perMinute;
    private final AuditRepository events;
    private final Map<String, Window> windows = new HashMap<>();

    public AssistantService(ScanRepository scans, DiffService diffs,
                            @Qualifier("llmAssistantProvider") AssistantProvider llm, FallbackProvider fallback,
                            @Value("${cyberquest.assistant.rate-limit-per-minute:20}") int perMinute,
                            AuditRepository events) {
        this.scans = scans;
        this.diffs = diffs;
        this.llm = llm;
        this.fallback = fallback;
        this.perMinute = perMinute;
        this.events = events;
    }

    public AssistantResponse ask(AssistantRequest request, String clientAddress) {
        validate(request);
        limit(clientAddress == null ? "unknown" : clientAddress);
        long started = System.nanoTime();
        ScanRecord scan = scans.findById(request.scanId()).orElseThrow(() -> ApiException.notFound("scan"));
        if (!ScanRecord.DONE.equals(scan.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "SCAN_NOT_READY",
                    "Scanarea selectată nu este finalizată. Alege o scanare terminată.",
                    "The selected scan is not finished. Choose a completed scan.");
        }
        EvidenceContext context = EvidenceContext.of(scan, previousDiff(scan));

        AssistantResponse response = null;
        try {
            if (llm.available()) {
                AssistantProvider.Answer answer = llm.answer(context, request.question(), request.language());
                if (answer != null && answer.grounded() && GroundingCheck.grounded(answer.text(), context)) {
                    boolean known = !Set.of(FallbackProvider.UNKNOWN_RO, FallbackProvider.UNKNOWN_EN)
                            .contains(answer.text().strip());
                    response = new AssistantResponse(answer.text(), AssistantResponse.SOURCE_LLM, known, scan.scanId());
                } else {
                    audit.info("assistant scan_id={} grounding_check=failed", scan.scanId());
                }
            }
        } catch (RuntimeException e) {
            // Provider exceptions may contain headers or request data: never log their messages or stack traces.
            audit.info("assistant scan_id={} provider_unavailable=true", scan.scanId());
        }
        if (response == null) {
            AssistantProvider.Answer answer = fallback.answer(context, request.question(), request.language());
            response = new AssistantResponse(answer.text(), AssistantResponse.SOURCE_FALLBACK, answer.grounded(),
                    scan.scanId());
        }
        long duration = (System.nanoTime() - started) / 1_000_000;
        audit.info("assistant scan_id={} source={} duration_ms={}", scan.scanId(), response.source(), duration);
        try {
            // Reuse the scan audit; it is removed by DELETE /api/history. Never persist chat contents.
            events.insert(scan.scanId(), "assistant_answered", Instant.now().toString(),
                    "{\"source\":\"" + response.source() + "\",\"duration_ms\":" + duration + "}");
        } catch (RuntimeException e) {
            // History may have been deleted while the provider was answering.
            audit.info("assistant scan_id={} audit_unavailable=true", scan.scanId());
        }
        return response;
    }

    private ScanDiff previousDiff(ScanRecord scan) {
        try {
            Set<String> ips = scan.devices().stream().map(d -> d.ip()).collect(java.util.stream.Collectors.toSet());
            // Match the application's comparison rule: same network and at least one shared device IP.
            for (long id : scans.doneIdsBefore(scan.scanId(), 100)) {
                ScanRecord before = scans.findById(id).orElse(null);
                if (before != null && Objects.equals(before.network(), scan.network())
                        && before.devices().stream().anyMatch(d -> ips.contains(d.ip()))) {
                    return diffs.compare(id, scan.scanId());
                }
            }
            return null;
        } catch (RuntimeException e) {
            // Comparatia e un plus: fara ea, asistentul raspunde doar din scanarea selectata.
            return null;
        }
    }

    private static void validate(AssistantRequest r) {
        if (r == null || r.scanId() == null || r.scanId() <= 0 || r.question() == null || r.question().isBlank()
                || r.question().length() > MAX_QUESTION || r.language() == null
                || !Set.of("ro", "en").contains(r.language())) {
            throw ApiException.badRequest("INVALID_ASSISTANT_REQUEST",
                    "Alege o scanare și scrie o întrebare de cel mult 500 de caractere (limba ro sau en).",
                    "Choose a scan and write a question of at most 500 characters (language ro or en).");
        }
    }

    private synchronized void limit(String address) {
        long now = System.currentTimeMillis();
        windows.entrySet().removeIf(e -> now - e.getValue().started() >= 60_000);
        Window window = windows.getOrDefault(address, new Window(now, 0));
        if (window.requests() >= perMinute || windows.size() >= 1024 && !windows.containsKey(address)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ASSISTANT_RATE_LIMIT",
                    "Prea multe întrebări într-un minut. Așteaptă puțin și încearcă din nou.",
                    "Too many questions in one minute. Wait a moment and try again.");
        }
        windows.put(address, new Window(window.started(), window.requests() + 1));
    }
}
