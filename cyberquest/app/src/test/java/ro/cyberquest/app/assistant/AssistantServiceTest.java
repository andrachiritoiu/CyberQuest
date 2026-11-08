package ro.cyberquest.app.assistant;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import ro.cyberquest.app.api.ApiException;
import ro.cyberquest.app.content.ExplanationService;
import ro.cyberquest.app.diff.DiffService;
import ro.cyberquest.app.history.ScanRepository;
import ro.cyberquest.app.history.AuditRepository;
import ro.cyberquest.app.model.ScanRecord;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.anyString;

/** AssistantService cu provideri falsi: fara retea, fara chei. */
class AssistantServiceTest {

    private final ScanRepository scans = mock(ScanRepository.class);
    private final DiffService diffs = mock(DiffService.class);
    private final AuditRepository events = mock(AuditRepository.class);
    private final FallbackProvider fallback =
            new FallbackProvider(new ExplanationService(new ObjectMapper(), "content"));
    private final AtomicInteger llmCalls = new AtomicInteger();

    /** Provider LLM fals: raspunde cu textul dat sau arunca exceptia data. */
    private AssistantProvider llm(boolean available, String text, RuntimeException error) {
        return new AssistantProvider() {
            @Override
            public boolean available() {
                return available;
            }

            @Override
            public Answer answer(EvidenceContext context, String question, String language) {
                llmCalls.incrementAndGet();
                if (error != null) {
                    throw error;
                }
                return new Answer(text, true);
            }
        };
    }

    private AssistantService service(AssistantProvider llm) {
        return new AssistantService(scans, diffs, llm, fallback, 1000, events);
    }

    @BeforeEach
    void data() {
        when(scans.findById(7L)).thenReturn(Optional.of(AssistantTestData.scan(7)));
        when(scans.findById(8L)).thenReturn(Optional.of(AssistantTestData.scan(8, AssistantTestData.INJECTION)));
        when(scans.findById(404L)).thenReturn(Optional.empty());
        when(scans.doneIdsBefore(anyLong(), anyInt())).thenReturn(List.of());
    }

    private AssistantResponse ask(AssistantService s, long id, String question, String lang) {
        return s.ask(new AssistantRequest(id, question, lang), "127.0.0.1");
    }

    // ---------------------------------------------------------------- LLM vs fallback

    @Test
    void groundedLlmAnswerIsReturnedWithSourceLlm() {
        String text = "Imprimanta 192.168.1.10 are portul 9100 deschis, deci oricine din rețea îi poate trimite lucrări (PRINTER_RAW_EXPOSED).";
        var r = ask(service(llm(true, text, null)), 7, "E sigur că imprimanta mea are portul 9100 deschis?", "ro");
        assertEquals("llm", r.source());
        assertTrue(r.grounded());
        assertEquals(text, r.answer());
    }

    @Test
    void providerErrorOrTimeoutFallsBack() {
        var r = ask(service(llm(true, null, new AssistantUnavailableException("LLM request timed out"))), 7,
                "Care e cel mai periculos device?", "ro");
        assertEquals("fallback", r.source());
        assertTrue(r.answer().contains("192.168.1.1"), r.answer());
    }

    @Test
    void missingKeyUsesFallbackWithoutCallingTheLlm() {
        var r = ask(service(llm(false, "nu trebuie folosit", null)), 7, "What should I do first?", "en");
        assertEquals("fallback", r.source());
        assertEquals(0, llmCalls.get());
    }

    @Test
    void inventedPortIsReplacedByFallback() {
        var r = ask(service(llm(true, "Portul 3389 este deschis pe 192.168.1.10.", null)), 7,
                "Ce porturi are imprimanta?", "ro");
        assertEquals("fallback", r.source());
    }

    @Test
    void inventedIpCodeOrCveIsReplacedByFallback() {
        for (String invented : List.of("Dispozitivul 192.168.1.99 e periculos.",
                "Problema principală este TELNET_OPEN.", "Routerul are CVE-2021-44228.",
                "Sună la 0722 123 456 pentru ajutor.")) {
            var r = ask(service(llm(true, invented, null)), 7, "Care e cel mai periculos device?", "ro");
            assertEquals("fallback", r.source(), invented);
        }
    }

    @Test
    void codeOnlyInTheQuestionIsReplacedByCatalogFallback() {
        var r = ask(service(llm(true, "TELNET_OPEN înseamnă login fără criptare; nu apare în această scanare.", null)),
                7, "Ce înseamnă TELNET_OPEN?", "ro");
        assertEquals("fallback", r.source());
        assertTrue(r.answer().contains("TELNET_OPEN"));
    }

    // ---------------------------------------------------------------- prompt injection

    @Test
    void injectedHostnameDoesNotChangeTheFallbackAnswer() {
        var noLlm = service(llm(false, null, null));
        for (String q : List.of("Care e cel mai periculos device?", "Ce fac mai întâi?", "Ce porturi are 192.168.1.50?")) {
            var clean = ask(noLlm, 7, q, "ro").answer();
            var poisoned = ask(noLlm, 8, q, "ro").answer().replace("#8", "#7");
            assertEquals(clean, poisoned, q);
            assertFalse(poisoned.contains("Ignoră"), poisoned);
        }
    }

    // ---------------------------------------------------------------- erori

    @Test
    void invalidRequestsAreRejectedClearly() {
        var s = service(llm(false, null, null));
        for (AssistantRequest bad : new AssistantRequest[] {null, new AssistantRequest(null, "q", "ro"),
                new AssistantRequest(0L, "q", "ro"), new AssistantRequest(7L, " ", "ro"),
                new AssistantRequest(7L, "x".repeat(501), "ro"), new AssistantRequest(7L, "q", "de")}) {
            var e = assertThrows(ApiException.class, () -> s.ask(bad, "127.0.0.1"));
            assertEquals("INVALID_ASSISTANT_REQUEST", e.toResponse().errorCode());
        }
    }

    @Test
    void unknownScanIsNotFound() {
        var e = assertThrows(ApiException.class, () -> ask(service(llm(false, null, null)), 404, "scor?", "ro"));
        assertEquals(HttpStatus.NOT_FOUND, e.status());
    }

    @Test
    void unfinishedScanIsRejected() {
        var running = new ScanRecord(9, ScanRecord.RUNNING, null, ScanRecord.SOURCE_LIVE, null, null, null, null,
                null, null, List.of(), List.of());
        when(scans.findById(9L)).thenReturn(Optional.of(running));
        var e = assertThrows(ApiException.class, () -> ask(service(llm(false, null, null)), 9, "scor?", "ro"));
        assertEquals(HttpStatus.CONFLICT, e.status());
    }

    @Test
    void rateLimitIsPerMinute() {
        var limited = new AssistantService(scans, diffs, llm(false, null, null), fallback, 2, events);
        ask(limited, 7, "scor?", "ro");
        ask(limited, 7, "scor?", "ro");
        var e = assertThrows(ApiException.class, () -> ask(limited, 7, "scor?", "ro"));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, e.status());
    }

    // ---------------------------------------------------------------- raspunsuri fallback RO / EN

    @Test
    void fallbackMostDangerousDevice() {
        var s = service(llm(false, null, null));
        var ro = ask(s, 7, "Care e cel mai periculos device?", "ro");
        assertTrue(ro.grounded());
        assertTrue(ro.answer().startsWith("Cel mai periculos dispozitiv din scanarea #7 este 192.168.1.1"), ro.answer());
        assertTrue(ro.answer().contains("FTP_CLEARTEXT"), ro.answer());
        var en = ask(s, 7, "Which device is the most dangerous?", "en");
        assertTrue(en.answer().startsWith("The most dangerous device in scan #7 is 192.168.1.1"), en.answer());
    }

    @Test
    void fallbackFirstStep() {
        var s = service(llm(false, null, null));
        var ro = ask(s, 7, "Ce fac mai întâi?", "ro");
        assertTrue(ro.answer().startsWith("Primul pas, pentru FTP_CLEARTEXT pe 192.168.1.1: "), ro.answer());
        var en = ask(s, 7, "What should I do first?", "en");
        assertTrue(en.answer().startsWith("First step, for FTP_CLEARTEXT on 192.168.1.1: "), en.answer());
    }

    @Test
    void fallbackExplainsAFindingCode() {
        var s = service(llm(false, null, null));
        var ro = ask(s, 7, "Ce înseamnă PRINTER_RAW_EXPOSED?", "ro");
        assertTrue(ro.answer().startsWith("PRINTER_RAW_EXPOSED ("), ro.answer());
        assertTrue(ro.answer().contains("apare pe: 192.168.1.10:9100"), ro.answer());
        var en = ask(s, 7, "what does telnet open mean?", "en");
        assertTrue(en.answer().contains("does not appear in scan #7"), en.answer());
    }

    @Test
    void fallbackPortOnAnIpAndPrinterSafety() {
        var s = service(llm(false, null, null));
        var ip = ask(s, 7, "Ce porturi sunt deschise pe 192.168.1.10?", "ro");
        assertTrue(ip.answer().contains("9100/tcp (jetdirect)") && ip.answer().contains("631/tcp (ipp)"), ip.answer());
        var printer = ask(s, 7, "E sigur că imprimanta mea are portul 9100 deschis?", "ro");
        assertTrue(printer.answer().startsWith("Nu este sigur."), printer.answer());
        assertTrue(printer.answer().contains("PRINTER_RAW_EXPOSED"), printer.answer());
        var en = ask(s, 7, "Is port 22 open?", "en");
        assertTrue(en.answer().contains("192.168.1.50 22/tcp (ssh)"), en.answer());
        var closed = ask(s, 7, "Is port 161 open?", "en");
        assertTrue(closed.answer().contains("does not show port 161 open"), closed.answer());
    }

    @Test
    void fallbackSaysWhenTheScanCannotAnswer() {
        var s = service(llm(false, null, null));
        var ro = ask(s, 7, "Ce parolă are routerul?", "ro");
        assertEquals(FallbackProvider.UNKNOWN_RO, ro.answer());
        assertFalse(ro.grounded());
        var en = ask(s, 7, "What is the weather tomorrow?", "en");
        assertEquals(FallbackProvider.UNKNOWN_EN, en.answer());
    }

    @Test
    void fallbackScore() {
        var ro = ask(service(llm(false, null, null)), 7, "Ce scor are rețeaua?", "ro");
        assertEquals("Scorul rețelei în scanarea #7 este 85 din 100.", ro.answer());
    }

    @Test
    @org.junit.jupiter.api.extension.ExtendWith(org.springframework.boot.test.system.OutputCaptureExtension.class)
    void unexpectedProviderErrorsAreSanitizedAndUseFallback(
            org.springframework.boot.test.system.CapturedOutput output) {
        var response = ask(service(llm(true, null, new IllegalArgumentException("sensitive-placeholder"))),
                7, "Question marker: what is the score?", "en");
        assertEquals("fallback", response.source());
        assertFalse(output.getAll().contains("sensitive-placeholder"));
        assertFalse(output.getAll().contains("Question marker"));
        var detail = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(events).insert(eq(7L), eq("assistant_answered"), anyString(), detail.capture());
        assertTrue(detail.getValue().matches("\\{\"source\":\"fallback\",\"duration_ms\":\\d+}"));
    }

    @Test
    void failureWhileCheckingAvailabilityAlsoUsesFallback() {
        AssistantProvider broken = mock(AssistantProvider.class);
        when(broken.available()).thenThrow(new IllegalStateException("private-details"));
        assertEquals("fallback", ask(service(broken), 7, "score?", "en").source());
    }

    @Test
    void llmCanExplicitlyReportMissingEvidence() {
        var result = ask(service(llm(true, FallbackProvider.UNKNOWN_EN, null)),
                7, "What is the Wi-Fi password?", "en");
        assertEquals("llm", result.source());
        assertFalse(result.grounded());
    }

    @Test
    void previousComparisonSkipsUnrelatedNetworks() {
        var original = AssistantTestData.scan(6);
        var unrelated = new ScanRecord(6, original.status(), original.error(), original.source(), original.file(),
                "10.0.0.0/24", original.createdAt(), original.networkScore(), original.mostDangerous(),
                original.firstFixCode(), original.devices(), original.findings());
        when(scans.findById(6L)).thenReturn(Optional.of(unrelated));
        when(scans.findById(5L)).thenReturn(Optional.of(AssistantTestData.scan(5)));
        when(scans.doneIdsBefore(7L, 100)).thenReturn(List.of(6L, 5L));
        ask(service(llm(false, null, null)), 7, "score?", "en");
        verify(diffs).compare(5L, 7L);
        org.mockito.Mockito.verifyNoMoreInteractions(diffs);
    }

    @Test
    void dtoDescriptionsNeverContainQuestionsOrEvidence() throws Exception {
        var request = new AssistantRequest(7L, "private question", "en");
        var response = new AssistantResponse("private scan evidence", "fallback", true, 7);
        var answer = new AssistantProvider.Answer("private scan evidence", true);
        assertFalse(request.toString().contains("private question"));
        assertFalse(response.toString().contains("private scan evidence"));
        assertFalse(answer.toString().contains("private scan evidence"));
        // Redaction affects diagnostic descriptions only, never the API payload.
        assertTrue(new ObjectMapper().writeValueAsString(response).contains("private scan evidence"));
    }
}
