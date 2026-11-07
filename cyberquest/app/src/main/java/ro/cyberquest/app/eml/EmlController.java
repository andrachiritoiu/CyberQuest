package ro.cyberquest.app.eml;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import ro.cyberquest.engine.eml.EmlAnalyzer;

import java.io.IOException;

/**
 * C12 (P3, bonus): POST /api/eml/analyze, multipart cu campul "file".
 * Antetul X-CyberQuest-Confirm il cere filtrul existent (LocalhostGuardFilter), ca pentru orice POST pe /api/**.
 * Numele fisierului trimis nu se foloseste si nu se salveaza.
 */
@RestController
@RequestMapping("/api/eml")
public class EmlController {

    private final EmlService service;

    public EmlController(EmlService service) {
        this.service = service;
    }

    @PostMapping(path = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public EmlAnalysisResponse analyze(@RequestPart(name = "file", required = false) MultipartFile file)
            throws IOException {
        if (file == null) {
            throw EmlService.fileRequired();
        }
        // Verificat inainte de a citi in memorie; Tomcat limiteaza oricum cererea la 10 MB.
        if (file.getSize() > EmlAnalyzer.MAX_EML_BYTES) {
            throw EmlService.tooLarge();
        }
        return service.analyze(file.getBytes());
    }
}
