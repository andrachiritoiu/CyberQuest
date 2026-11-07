package ro.cyberquest.app.eml;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.engine.eml.EmlAnalysis;
import ro.cyberquest.engine.eml.EmlAnalyzer;
import ro.cyberquest.engine.eml.EmlParseException;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * C12: analiza .eml (motorul B11) + un eveniment de audit EML_ANALYZED.
 * Nu salveaza e-mailul, nu atinge tabela scans, nu genereaza notificari si nu are legatura cu scorul retelei.
 */
@Service
public class EmlService {

    private static final Logger log = LoggerFactory.getLogger(EmlService.class);

    private final EmlAnalyzer analyzer = new EmlAnalyzer();
    private final EmlAuditRepository audit;
    private final ObjectMapper mapper;

    public EmlService(EmlAuditRepository audit, ObjectMapper mapper) {
        this.audit = audit;
        this.mapper = mapper;
    }

    public EmlAnalysisResponse analyze(byte[] eml) {
        if (eml.length > EmlAnalyzer.MAX_EML_BYTES) {
            throw tooLarge();
        }
        EmlAnalysis analysis;
        try {
            analysis = analyzer.analyze(eml);
        } catch (EmlParseException e) {
            // Mesajul tehnic ramane in log (fara continut); utilizatorul primeste doar codul si un text clar.
            log.info("Analiza .eml refuzata ({}): {}", e.code(), e.getMessage());
            throw toApi(e.code());
        }
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("size_bytes", eml.length);
        detail.put("sha256", sha256(eml));
        detail.put("clues", analysis.clues().size());
        audit.insert(EmlAuditRepository.STEP_ANALYZED, Instant.now().truncatedTo(ChronoUnit.MILLIS).toString(),
                toJson(detail));
        return EmlAnalysisResponse.from(analysis);
    }

    static ApiException toApi(EmlParseException.Code code) {
        return switch (code) {
            case EML_TOO_LARGE -> tooLarge();
            case EML_EMPTY -> new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "EML_EMPTY",
                    "Fișierul este gol. Alege un mesaj salvat ca .eml.",
                    "The file is empty. Choose a message saved as .eml.");
            case EML_INVALID -> new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "EML_INVALID",
                    "Fișierul nu pare a fi un e-mail valid. Salvează mesajul din aplicația de e-mail ca fișier .eml.",
                    "The file does not look like a valid e-mail. Save the message from your e-mail app as an .eml file.");
        };
    }

    /** 413 EML_TOO_LARGE; folosit si de ErrorAdvice pentru cererile respinse de Tomcat (peste 10 MB). */
    public static ApiException tooLarge() {
        return new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "EML_TOO_LARGE",
                "Fișierul este prea mare. Limita pentru un e-mail este 1 MB.",
                "The file is too large. The limit for an e-mail is 1 MB.");
    }

    /** 400 FILE_REQUIRED cu mesaj pentru .eml; folosit si de ErrorAdvice (cerere multipart stricata). */
    public static ApiException fileRequired() {
        return ApiException.badRequest("FILE_REQUIRED",
                "Alege un fișier .eml (un e-mail salvat).",
                "Choose an .eml file (a saved e-mail).");
    }

    private static String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponibil", e);
        }
    }

    private String toJson(Map<String, Object> detail) {
        try {
            return mapper.writeValueAsString(detail);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Nu pot serializa detaliile de audit", e);
        }
    }
}
