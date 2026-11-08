package ro.cyberquest.app.api;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.prefs.PreferencesService;
import ro.cyberquest.app.report.PdfReportService;
import ro.cyberquest.app.report.ReportBuilder;

/**
 * GET /api/reports/{id}[?lang=ro|en] (C9): raportul PDF local al scanarii selectate.
 * Fara lang se foloseste limba din preferinte. Acelasi acces ca GET /api/scans/{id}.
 */
@RestController
public class ReportController {

    private final ScanRepository scans;
    private final ReportBuilder builder;
    private final PdfReportService pdf;
    private final PreferencesService preferences;

    public ReportController(ScanRepository scans, ReportBuilder builder, PdfReportService pdf,
                            PreferencesService preferences) {
        this.scans = scans;
        this.builder = builder;
        this.pdf = pdf;
        this.preferences = preferences;
    }

    @GetMapping("/api/reports/{id}")
    public ResponseEntity<byte[]> report(@PathVariable long id, @RequestParam(name = "lang", required = false) String lang) {
        if (lang != null && !lang.equals("ro") && !lang.equals("en")) {
            throw ApiException.badRequest("INVALID_LANGUAGE",
                    "Limba raportului trebuie să fie „ro” sau „en”.",
                    "The report language must be \"ro\" or \"en\".");
        }
        String language = lang != null ? lang : preferences.get().language();
        ScanRecord scan = scans.findById(id).orElseThrow(() -> ApiException.notFound("scanarea " + id));
        byte[] bytes = pdf.render(builder.build(scan, language));
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename("cyberquest-scan-" + id + "-" + language + ".pdf").build().toString())
                .body(bytes);
    }
}
