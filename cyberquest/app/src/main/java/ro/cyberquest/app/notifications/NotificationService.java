package ro.cyberquest.app.notifications;

import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.content.ExplanationService;
import ro.cyberquest.app.diff.DiffService;
import ro.cyberquest.app.diff.ScanDiff;
import ro.cyberquest.app.history.NotificationRepository;
import ro.cyberquest.app.history.NotificationRepository.Row;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.prefs.PreferencesService;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/**
 * Notificari dupa import sau scanare (C6). Generarea este idempotenta: aceeasi scanare procesata de mai multe
 * ori nu dubleaza nimic (UNIQUE + INSERT OR IGNORE).
 *
 * <p>Evenimente: SCORE_BELOW_THRESHOLD, HIGH_FINDING; fata de scanarea anterioara comparabila:
 * NEW_DEVICE, NEW_PORT, FINDING_RESOLVED.
 *
 * <p>Scorul: se salveaza un eveniment pentru orice scor sub 100, dar se afiseaza doar daca scorul este sub pragul
 * curent din preferinte. Astfel o schimbare de prag se vede imediat.
 *
 * <p>Scanarea anterioara comparabila: cea mai recenta scanare "done" mai veche, din aceeasi retea (sau ambele
 * necunoscute) si cu cel putin un IP comun. Fara IP comun (ex. doua fisiere de test fara legatura) nu se compara,
 * ca sa nu apara zeci de "dispozitiv nou" false.
 */
@Service
public class NotificationService {

    public static final String SCORE_BELOW_THRESHOLD = "SCORE_BELOW_THRESHOLD";
    public static final String HIGH_FINDING = "HIGH_FINDING";
    public static final String NEW_DEVICE = "NEW_DEVICE";
    public static final String NEW_PORT = "NEW_PORT";
    public static final String FINDING_RESOLVED = "FINDING_RESOLVED";

    /** Cate scanari anterioare se verifica pentru comparatie. */
    private static final int LOOKBACK = 10;

    public record Notification(long id, long scanId, String eventType, String subjectKey, String severity,
                               String category, boolean read, String createdAt, String messageRo, String messageEn) {
    }

    private final ScanRepository scans;
    private final NotificationRepository repo;
    private final PreferencesService preferences;
    private final ExplanationService explanations;

    public NotificationService(ScanRepository scans, NotificationRepository repo, PreferencesService preferences,
                               ExplanationService explanations) {
        this.scans = scans;
        this.repo = repo;
        this.preferences = preferences;
        this.explanations = explanations;
    }

    /** Se apeleaza dupa ce o scanare a fost salvata cu status "done". Sigur de apelat de mai multe ori. */
    public void onScanCompleted(long scanId) {
        ScanRecord scan = scans.findById(scanId).orElse(null);
        if (scan == null || !ScanRecord.DONE.equals(scan.status())) {
            return;
        }
        onScanCompleted(scan);
    }

    /** Pentru fluxul de import: rezultatul e salvat, dar statusul devine "done" abia dupa notificari si trace. */
    public void onScanCompleted(ScanRecord scan) {
        long scanId = scan.scanId();
        if (scan.networkScore() != null && scan.networkScore() < 100) {
            repo.insertIgnore(scanId, SCORE_BELOW_THRESHOLD, "score", "medium", "score");
        }
        for (FindingView f : scan.findings()) {
            if ("high".equalsIgnoreCase(f.severity())) {
                repo.insertIgnore(scanId, HIGH_FINDING, DiffService.key(f.ip(), f.code(), f.port(), f.protocol()),
                        "high", "risk");
            }
        }
        previousComparable(scan).ifPresent(prev -> {
            ScanDiff diff = DiffService.diff(prev, scan);
            for (ScanDiff.DeviceRef d : diff.devicesNew()) {
                repo.insertIgnore(scanId, NEW_DEVICE, d.ip(), "medium", "inventory");
            }
            for (ScanDiff.PortRef p : diff.portsOpened()) {
                repo.insertIgnore(scanId, NEW_PORT, p.ip() + "|" + p.port() + "|" + p.protocol(), "medium", "inventory");
            }
            for (ScanDiff.FindingRef f : diff.findingsResolved()) {
                repo.insertIgnore(scanId, FINDING_RESOLVED, DiffService.key(f.ip(), f.code(), f.port(), f.protocol()),
                        "info", "progress");
            }
        });
    }

    /** GET /api/notifications: cele mai noi primele; scorul apare doar sub pragul curent. */
    public List<Notification> list(boolean unreadOnly) {
        int threshold = preferences.notificationThreshold();
        List<Notification> out = new ArrayList<>();
        for (Row r : repo.list()) {
            if (unreadOnly && r.read()) {
                continue;
            }
            if (SCORE_BELOW_THRESHOLD.equals(r.eventType())
                    && (r.scanScore() == null || r.scanScore() >= threshold)) {
                continue;
            }
            String[] text = message(r, threshold);
            out.add(new Notification(r.id(), r.scanId(), r.eventType(), r.subjectKey(), r.severity(), r.category(),
                    r.read(), r.createdAt(), text[0], text[1]));
        }
        return out;
    }

    public void markRead(long id) {
        if (!repo.markRead(id)) {
            throw ApiException.notFound("notificarea " + id);
        }
    }

    public Optional<ScanRecord> previousComparable(ScanRecord scan) {
        Set<String> ips = new HashSet<>();
        for (DeviceView d : scan.devices()) {
            ips.add(d.ip());
        }
        for (long id : scans.doneIdsBefore(scan.scanId(), LOOKBACK)) {
            ScanRecord prev = scans.findById(id).orElse(null);
            if (prev == null || !Objects.equals(prev.network(), scan.network())) {
                continue;
            }
            if (prev.devices().stream().anyMatch(d -> ips.contains(d.ip()))) {
                return Optional.of(prev);
            }
        }
        return Optional.empty();
    }

    /** Textele se construiesc la citire, deci folosesc mereu explicatiile curente ale lui E. */
    private String[] message(Row r, int threshold) {
        String[] k = r.subjectKey().split("\\|", -1);
        return switch (r.eventType()) {
            case SCORE_BELOW_THRESHOLD -> new String[]{
                    "Scorul rețelei este " + r.scanScore() + ", sub pragul tău de " + threshold + ".",
                    "Network score is " + r.scanScore() + ", below your threshold of " + threshold + "."};
            case HIGH_FINDING -> new String[]{
                    "Risc mare pe " + k[0] + ": " + title(k[1], "ro") + port(k, "ro") + ".",
                    "High risk on " + k[0] + ": " + title(k[1], "en") + port(k, "en") + "."};
            case FINDING_RESOLVED -> new String[]{
                    "Rezolvat pe " + k[0] + ": " + title(k[1], "ro") + port(k, "ro") + ". Bravo!",
                    "Fixed on " + k[0] + ": " + title(k[1], "en") + port(k, "en") + ". Well done!"};
            case NEW_DEVICE -> new String[]{
                    "Dispozitiv nou în rețea: " + k[0] + ".",
                    "New device on the network: " + k[0] + "."};
            case NEW_PORT -> new String[]{
                    "Port nou deschis pe " + k[0] + ": " + k[1] + "/" + k[2] + ".",
                    "New open port on " + k[0] + ": " + k[1] + "/" + k[2] + "."};
            default -> new String[]{r.eventType(), r.eventType()};
        };
    }

    private String title(String code, String lang) {
        if (code == null || code.isEmpty()) {
            return "?";
        }
        return explanations.get(code, lang).title();
    }

    private static String port(String[] key, String lang) {
        if (key.length < 4 || key[2].isEmpty()) {
            return "";
        }
        String proto = key[3].isEmpty() ? "" : "/" + key[3].toLowerCase(Locale.ROOT);
        return " (port " + key[2] + proto + ")";
    }
}
