package ro.cyberquest.app.ask;

import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;

@Service
public class RepositoryScanEvidenceSource implements ScanEvidenceSource {
    private final ScanRepository repository;
    private final ScanAccessPolicy access;

    public RepositoryScanEvidenceSource(ScanRepository repository, ScanAccessPolicy access) {
        this.repository = repository;
        this.access = access;
    }

    @Override
    public ScanRecord loadAuthorized(Principal user, long scanId) {
        if (user == null || user.getName() == null || user.getName().isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "AUTHENTICATION_REQUIRED",
                    "Autentifică-te pentru a consulta scanarea.", "Sign in to access the scan.");
        }
        // Check access before even revealing whether the ID exists.
        access.requireRead(user, scanId);
        return repository.findById(scanId).orElseThrow(() -> ApiException.notFound("scan"));
    }
}
