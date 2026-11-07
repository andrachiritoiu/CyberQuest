package ro.cyberquest.app.ask;

import java.util.List;

public record AskResponse(String answer, boolean grounded, List<Evidence> evidence, long scanId) {
    public AskResponse {
        evidence = List.copyOf(evidence);
    }

    /** Values are copied from this scan, never from the question or another scan. */
    public record Evidence(String deviceIp, Integer port, String protocol, String state,
                           String service, String product, String version,
                           String findingCode, String evidenceId) { }
}
