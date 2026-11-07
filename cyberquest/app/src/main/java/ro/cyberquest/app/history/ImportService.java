package ro.cyberquest.app.history;

import com.cyberquest.engine.NmapParseException;
import com.cyberquest.engine.NmapXmlParser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.analysis.EngineAdapter;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.model.ScanData;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.notifications.NotificationService;

import java.nio.charset.StandardCharsets;

/**
 * Import offline al unui XML nmap: analiza (motorul lui B) + salvare in istoric.
 * Un fisier stricat nu se salveaza si nu afecteaza importurile urmatoare.
 */
@Service
public class ImportService {

    private static final Logger log = LoggerFactory.getLogger(ImportService.class);

    private final EngineAdapter engine;
    private final ScanRepository scans;
    private final NotificationService notifications;

    public ImportService(EngineAdapter engine, ScanRepository scans, NotificationService notifications) {
        this.engine = engine;
        this.scans = scans;
        this.notifications = notifications;
    }

    public ScanRecord importXml(String fileName, byte[] xml) {
        if (xml.length > NmapXmlParser.MAX_XML_BYTES) {
            throw fileTooLarge();
        }
        ScanData data;
        try {
            data = engine.analyze(fileName, xml);
        } catch (NmapParseException e) {
            // Mesajul tehnic ramane in log; utilizatorul primeste un text clar, fara detalii interne.
            log.info("Import refuzat ({}): {}", fileName, e.getMessage());
            throw parseError();
        }
        // TODO(C7): etapele de audit (start, xml_read, rules, score, history_compared, report).
        long id = scans.save(ScanRecord.SOURCE_IMPORT, data, new String(xml, StandardCharsets.UTF_8));
        try {
            notifications.onScanCompleted(id);
        } catch (RuntimeException e) {
            // Scanarea e deja salvata; o problema la notificari nu are voie sa strice importul.
            log.warn("Notificarile pentru scanarea {} nu au putut fi generate", id, e);
        }
        return scans.findById(id).orElseThrow();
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
