package ro.cyberquest.app.ask;

import java.security.Principal;
import ro.cyberquest.app.model.ScanRecord;

/** Returns a persisted scan only after authenticating and authorizing its caller. */
public interface ScanEvidenceSource {
    ScanRecord loadAuthorized(Principal user, long scanId);
}
