package ro.cyberquest.app.model;

/** Un finding calculat de motor (B). Aplicatia nu recalculeaza severitatea sau punctele. */
public record FindingView(String ip, Integer port, String protocol, String code, String severity, int points,
                          String evidenceId, Integer evidenceLine, String evidence) {
}
