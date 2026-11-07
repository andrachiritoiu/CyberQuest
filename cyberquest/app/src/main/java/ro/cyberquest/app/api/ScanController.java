package ro.cyberquest.app.api;

import com.cyberquest.engine.NmapXmlParser;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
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
import ro.cyberquest.app.history.ImportService;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.model.ScanSummary;

import java.io.IOException;
import java.util.List;

/** Scanari: import (C3), lista si detaliu din SQLite. Compare (C5) si trace (C7) sunt inca mock. */
@RestController
@RequestMapping("/api/scans")
public class ScanController {

    private final ScanRepository scans;
    private final ImportService importer;
    private final MockData mock;

    public ScanController(ScanRepository scans, ImportService importer, MockData mock) {
        this.scans = scans;
        this.importer = importer;
        this.mock = mock;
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

    /** TODO(C5): DiffService. Acum: verifica ca ambele scanari exista, apoi intoarce mock-ul marcat "mock": true. */
    @GetMapping("/{id}/compare/{other}")
    public JsonNode compare(@PathVariable long id, @PathVariable long other) {
        get(id);
        get(other);
        if (id == other) {
            throw ApiException.badRequest("SAME_SCAN",
                    "Alege două scanări diferite pentru comparație.",
                    "Choose two different scans to compare.");
        }
        ObjectNode diff = (ObjectNode) mock.load("compare");
        diff.put("before_scan_id", id);
        diff.put("after_scan_id", other);
        diff.put("mock", true);
        return diff;
    }

    /** TODO(C7): TraceService. Acum: verifica ca scanarea exista, apoi intoarce mock-ul marcat "mock": true. */
    @GetMapping("/{id}/trace")
    public JsonNode trace(@PathVariable long id) {
        get(id);
        ObjectNode trace = (ObjectNode) mock.load("trace");
        trace.put("scan_id", id);
        trace.put("mock", true);
        return trace;
    }

    /** Numele fisierului vine de la utilizator: pastram doar numele de baza, fara cai si caractere de control. */
    static String safeFileName(String name) {
        if (name == null || name.isBlank()) {
            return "upload.xml";
        }
        String base = name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1).replaceAll("\\p{Cntrl}", "").strip();
        if (base.isEmpty()) {
            return "upload.xml";
        }
        return base.length() > 128 ? base.substring(0, 128) : base;
    }
}
