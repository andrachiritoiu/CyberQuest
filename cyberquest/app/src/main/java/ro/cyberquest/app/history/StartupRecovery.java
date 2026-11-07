package ro.cyberquest.app.history;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** La pornire: scanarile ramase "running" (aplicatia s-a oprit in timpul lor) devin "failed". */
@Component
public class StartupRecovery implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StartupRecovery.class);

    private final ScanRepository scans;

    public StartupRecovery(ScanRepository scans) {
        this.scans = scans;
    }

    @Override
    public void run(ApplicationArguments args) {
        int n = scans.failInterrupted();
        if (n > 0) {
            log.warn("{} scanari intrerupte au fost marcate failed", n);
        }
    }
}
