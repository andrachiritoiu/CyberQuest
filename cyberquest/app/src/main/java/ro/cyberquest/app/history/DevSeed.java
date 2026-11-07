package ro.cyberquest.app.history;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import ro.cyberquest.app.api.MockData;
import ro.cyberquest.app.model.ScanData;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.notifications.NotificationService;

/**
 * Doar cu profilul "dev": daca istoricul e gol, incarca scanarile demonstrative mock/scan-1 si mock/scan-2
 * (60 -> 100, 3 findings rezolvate), ca D sa aiba date complete pana cand motorul are reguli si scor.
 * Nu ruleaza niciodata in demo (fara profil) sau in teste.
 */
@Component
@Profile("dev")
public class DevSeed implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevSeed.class);

    private final ScanRepository scans;
    private final MockData mock;
    private final ObjectMapper mapper;
    private final NotificationService notifications;

    public DevSeed(ScanRepository scans, MockData mock, ObjectMapper mapper, NotificationService notifications) {
        this.scans = scans;
        this.mock = mock;
        this.mapper = mapper;
        this.notifications = notifications;
    }

    @Override
    public void run(ApplicationArguments args) throws JsonProcessingException {
        if (!scans.list().isEmpty()) {
            return;
        }
        for (String name : new String[]{"scan-1", "scan-2"}) {
            ScanData data = mapper.treeToValue(mock.load(name), ScanData.class);
            notifications.onScanCompleted(scans.save(ScanRecord.SOURCE_IMPORT, data, null));
        }
        log.info("Profil dev: am incarcat 2 scanari demonstrative in istoric");
    }
}
