package ro.cyberquest.app.api;

import com.cyberquest.engine.NmapXmlParser;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import ro.cyberquest.app.diff.DiffService;
import ro.cyberquest.app.diff.ScanDiff;
import ro.cyberquest.app.history.ImportService;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.model.ScanSummary;
import ro.cyberquest.app.trace.TraceService;

import java.io.IOException;
import java.util.List;

/** Scanari: import (C3), lista si detaliu din SQLite, compare (C5), trace (C7). */
@RestController
@RequestMapping("/api/scans")
public class ScanController {

    private final ScanRepository scans;
    private final ImportService importer;
    private final DiffService diffs;
    private final TraceService traces;

    public ScanController(ScanRepository scans, ImportService importer, DiffService diffs, TraceService traces) {
        this.scans = scans;
        this.importer = importer;
        this.diffs = diffs;
        this.traces = traces;
    }

    @GetMapping
    public List<ScanSummary> list() {
        return scans.list();
    }

    @GetMapping("/{id}")
    public ScanRecord get(@PathVariable long id) {
        return scans.findById(id).orElseThrow(() -> ApiException.notFound("scanarea " + id));
    }

    @PostMapping(path = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ScanRecord importXml(@RequestPart("file") MultipartFile file) throws IOException {
        // Limita e impusa si de Tomcat (multipart), dar o verificam si aici, inainte de a citi in memorie.
        if (file.getSize() > NmapXmlParser.MAX_XML_BYTES) {
            throw ImportService.fileTooLarge();
        }
        if (file.isEmpty()) {
            throw ImportService.parseError();
        }
        return importer.importXml(safeFileName(file.getOriginalFilename()), file.getBytes());
    }

    /** Before/after: id = inainte, other = dupa (C5). */
    @GetMapping("/{id}/compare/{other}")
    public ScanDiff compare(@PathVariable long id, @PathVariable long other) {
        return diffs.compare(id, other);
    }

    /** Scan Trace (C7): etapele de audit si linia din XML pentru fiecare finding. */
    @GetMapping("/{id}/trace")
    public TraceService.Trace trace(@PathVariable long id) {
        return traces.trace(id);
    }

    /**
     * Numele fisierului vine de la utilizator: pastram doar numele de baza, fara cai, caractere de control
     * sau "..". Este doar o eticheta in istoric; nu se scrie niciodata un fisier cu acest nume.
     */
    static String safeFileName(String name) {
        if (name == null || name.isBlank()) {
            return "upload.xml";
        }
        String base = name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1).replaceAll("\\p{Cntrl}", "").strip();
        if (base.isEmpty() || base.chars().allMatch(c -> c == '.')) {
            return "upload.xml"; // ".", "..", "..." nu sunt nume de fisier
        }
        base = base.replace("..", "_");
        return base.length() > 128 ? base.substring(0, 128) : base;
    }
}
