package ro.cyberquest.app.eml;

import ro.cyberquest.engine.eml.EmlAddress;
import ro.cyberquest.engine.eml.EmlAnalysis;

import java.util.List;

/**
 * Raspunsul POST /api/eml/analyze (snake_case prin configurarea globala Jackson).
 * Fara corpul mesajului, fara URL-uri complete, fara adrese de e-mail complete (doar {@code a***@domeniu})
 * si fara continutul atasamentelor. Intentionat nu exista verdict sau scor de risc.
 */
public record EmlAnalysisResponse(List<Clue> clues, Headers headers, List<Link> links, List<Attachment> attachments,
                                  Authentication authentication, List<Limitation> limitations) {

    public record Clue(String code, String strength, String evidence, String explanationRo, String explanationEn) {
    }

    public record Headers(String from, String replyTo, String returnPath, String subject, String date,
                          int receivedHops) {
    }

    public record Link(String displayDomain, String targetDomainDefanged, boolean mismatch) {
    }

    public record Attachment(String filenameSanitized, String declaredType, long size) {
    }

    /** {@code pass | fail | softfail | neutral | none | error | unknown | signed_unverified | not_available}. */
    public record Authentication(String spf, String dkim, String dmarc) {
    }

    public record Limitation(String ro, String en) {
    }

    static EmlAnalysisResponse from(EmlAnalysis a) {
        return new EmlAnalysisResponse(
                a.clues().stream().map(c -> new Clue(c.code(), c.strength().wireName(), c.evidence(),
                        c.explanationRo(), c.explanationEn())).toList(),
                new Headers(masked(a.headers().from()), masked(a.headers().replyTo()), masked(a.headers().returnPath()),
                        a.headers().subject(), a.headers().date(), a.headers().receivedHops()),
                a.links().stream().map(l -> new Link(l.displayDomain(), l.targetDomainDefanged(), l.mismatch())).toList(),
                a.attachments().stream().map(f -> new Attachment(f.filename(), f.declaredType(), f.size())).toList(),
                new Authentication(a.authentication().spf().wireName(), a.authentication().dkim().wireName(),
                        a.authentication().dmarc().wireName()),
                a.limitations().stream().map(l -> new Limitation(l.ro(), l.en())).toList());
    }

    private static String masked(EmlAddress address) {
        return address == null ? null : address.masked();
    }
}
