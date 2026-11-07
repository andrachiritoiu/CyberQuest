package ro.cyberquest.app.api;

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

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * Scanari: lista, detaliu, import, compare, trace.
 * TODO(C2/C3/C5/C7): acum din mock; trece pe SQLite + engine.
 */
@RestController
@RequestMapping("/api/scans")
public class ScanController {

    private final MockData mock;

    public ScanController(MockData mock) {
        this.mock = mock;
    }

    @GetMapping
    public JsonNode list() {
        return mock.load("scans");
    }

    @GetMapping("/{id}")
    public JsonNode get(@PathVariable long id) {
        return mock.scan(id);
    }

    @PostMapping(path = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public JsonNode importXml(@RequestPart("file") MultipartFile file) throws IOException {
        // Mock: doar o verificare grosiera ca e XML. Parser-ul real (B2) decide in C3.
        if (file.isEmpty() || !looksLikeXml(file)) {
            throw parseError();
        }
        ObjectNode scan = mock.scan(1);
        scan.put("file", safeFileName(file.getOriginalFilename()));
        return scan;
    }

    @GetMapping("/{id}/compare/{other}")
    public JsonNode compare(@PathVariable long id, @PathVariable long other) {
        mock.scan(id);
        mock.scan(other);
        if (id == other) {
            throw ApiException.badRequest("SAME_SCAN",
                    "Alege două scanări diferite pentru comparație.",
                    "Choose two different scans to compare.");
        }
        ObjectNode diff = (ObjectNode) mock.load("compare");
        diff.put("before_scan_id", id);
        diff.put("after_scan_id", other);
        return diff;
    }

    @GetMapping("/{id}/trace")
    public JsonNode trace(@PathVariable long id) {
        mock.scan(id);
        ObjectNode trace = (ObjectNode) mock.load("trace");
        trace.put("scan_id", id);
        return trace;
    }

    static ApiException parseError() {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "PARSE_ERROR",
                "Fișierul nu este un rezultat nmap XML valid. Verifică că ai salvat scanarea cu opțiunea -oX.",
                "The file is not a valid nmap XML result. Make sure the scan was saved with the -oX option.");
    }

    private static boolean looksLikeXml(MultipartFile file) throws IOException {
        try (InputStream in = file.getInputStream()) {
            String head = new String(in.readNBytes(256), StandardCharsets.UTF_8).replace("﻿", "").stripLeading();
            return head.startsWith("<");
        }
    }

    /** Numele fisierului vine de la utilizator: pastram doar numele de baza, fara cai si caractere de control. */
    static String safeFileName(String name) {
        if (name == null || name.isBlank()) {
            return "upload.xml";
        }
        String base = name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1).replaceAll("\\p{Cntrl}", "");
        if (base.isBlank()) {
            return "upload.xml";
        }
        return base.length() > 128 ? base.substring(0, 128) : base;
    }
}
