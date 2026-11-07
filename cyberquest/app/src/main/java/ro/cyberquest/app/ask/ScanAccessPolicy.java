package ro.cyberquest.app.ask;

import java.security.Principal;

/** Backend-owned authorization boundary; never derive identity from JSON or a user header. */
public interface ScanAccessPolicy {
    void requireRead(Principal user, long scanId);
}
