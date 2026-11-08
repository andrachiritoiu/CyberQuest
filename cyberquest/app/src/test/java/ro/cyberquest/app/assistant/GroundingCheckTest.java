package ro.cyberquest.app.assistant;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GroundingCheckTest {
    private final EvidenceContext context = EvidenceContext.of(AssistantTestData.scan(7), null);

    @ParameterizedTest
    @ValueSource(strings = {
            "Porturile 22, 3389 sunt deschise.", "Ports 22 and 3389 are open.",
            "Port: 3389 is open.", "UDP 3389 is open.", "3389 is open.",
            "Connect to 192.168.1.99:22.", "Connect to fe80::1234.",
            "There is telnet_open.", "Call +40 722 123 456.", "It has CVE-2021-44228.",
            "MAC 18:5E:0F:E3:31:86.",
            "One sentence. Two sentences. Three sentences. Four sentences. Five sentences."
    })
    void unsupportedIdentifiersOrOverlongAnswersAreRejected(String answer) {
        assertFalse(GroundingCheck.grounded(answer, context), answer);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "192.168.1.10 has port 9100 open (PRINTER_RAW_EXPOSED).",
            "Ports 21, 22 and 443 are open.", "Porturile 21 și 22 sunt deschise.",
            "SSH_OPEN is informational on 192.168.1.50:22.",
            "The scan does not show information about this."
    })
    void recordedIdentifiersAndUnknownAnswerAreAccepted(String answer) {
        assertTrue(GroundingCheck.grounded(answer, context), answer);
    }
}
