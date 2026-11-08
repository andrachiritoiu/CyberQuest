package ro.cyberquest.app.live;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.api.GuardErrors;
import ro.cyberquest.app.history.ImportService;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.net.TeamHotspot;
import ro.cyberquest.app.scan.NmapRunner;
import ro.cyberquest.app.scan.NmapScanException;
import ro.cyberquest.app.scan.NmapScanResult;
import ro.cyberquest.engine.guard.GuardDecision;
import ro.cyberquest.engine.guard.ScopeGuard;

import java.nio.file.Files;
import java.time.Instant;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Scanare live (C8): ScopeGuard -> rand "running" -> NmapRunner (A6) pe un fir separat -> acelasi flux ca importul.
 *
 * <ul>
 *   <li>Guardrail-ul ruleaza de doua ori: aici, inainte de orice (refuz imediat 400/403), si in NmapRunner,
 *       cu reteaua detectata din nou chiar inainte de nmap (daca laptopul a schimbat reteaua intre timp,
 *       scanarea devine "failed" cu codul refuzului).</li>
 *   <li>O singura scanare odata: a doua cerere primeste 409 SCAN_IN_PROGRESS.</li>
 *   <li>UI-ul face polling pe GET /api/scans/{id} pana cand status != running.</li>
 * </ul>
 */
@Service
public class LiveScanService {

    private static final Logger log = LoggerFactory.getLogger(LiveScanService.class);

    public record LiveScanAccepted(long scanId, String status, String target) {
    }

    private final TeamHotspot team;
    private final NmapRunner nmap;
    private final ScanRepository scans;
    private final ImportService importer;
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "cyberquest-live-scan");
        t.setDaemon(true);
        return t;
    });

    private Long running;

    public LiveScanService(TeamHotspot team, NmapRunner nmap, ScanRepository scans, ImportService importer) {
        this.team = team;
        this.nmap = nmap;
        this.scans = scans;
        this.importer = importer;
    }

    public LiveScanAccepted start(String target, boolean confirm) {
        GuardDecision decision = ScopeGuard.check(target, team.currentContext(), confirm);
        if (!decision.allowed()) {
            throw GuardErrors.toException(decision);
        }
        String normalized = decision.normalizedTarget();
        long id;
        synchronized (this) {
            if (running != null) {
                throw new ApiException(HttpStatus.CONFLICT, "SCAN_IN_PROGRESS",
                        "O scanare este deja în curs (scanarea " + running + "). Așteaptă să se termine.",
                        "A scan is already running (scan " + running + "). Wait for it to finish.");
            }
            id = scans.create(ScanRecord.SOURCE_LIVE, null, normalized);
            running = id;
        }
        Instant start = Instant.now();
        executor.submit(() -> run(id, normalized, start));
        return new LiveScanAccepted(id, ScanRecord.RUNNING, normalized);
    }

    /** Pentru teste si UI: id-ul scanarii in curs sau null. */
    public synchronized Long running() {
        return running;
    }

    private void run(long id, String target, Instant start) {
        try {
            // Reteaua se detecteaza din nou: guardrail-ul din NmapRunner vede starea de acum, nu cea de la cerere.
            NmapScanResult result = nmap.scan(target, team.currentContext(), true);
            byte[] xml = Files.readAllBytes(result.xmlFile());
            for (String warning : result.discovery().warnings()) {
                log.warn("Scanarea live {}: {}", id, warning);
            }
            importer.completeLive(id, result.xmlFile().getFileName().toString(), xml, start, result.target(),
                    result.discovery().toDetail());
        } catch (NmapScanException e) {
            // NMAP_FAILED, NMAP_NOT_FOUND sau NMAP_PERMISSION (vezi ProcessNmapRunner.classify)
            String code = e.isGuardDenial() ? e.decision().code().name() : e.errorCode();
            log.warn("Scanarea live {} a esuat ({}): {}", id, code, e.getMessage());
            scans.fail(id, code);
        } catch (Exception e) {
            log.error("Scanarea live {} a esuat", id, e);
            scans.fail(id, "INTERNAL_ERROR");
        } finally {
            synchronized (this) {
                running = null;
            }
        }
    }

    @PreDestroy
    void shutdown() throws InterruptedException {
        executor.shutdownNow();
        executor.awaitTermination(5, TimeUnit.SECONDS);
    }
}
