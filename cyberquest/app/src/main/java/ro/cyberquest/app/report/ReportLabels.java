package ro.cyberquest.app.report;

import java.util.Map;

/** Etichetele tabelelor si mesajele fixe ale raportului (E8: "C defineste etichetele localizate"). */
final class ReportLabels {

    private final Map<String, String> m;

    private ReportLabels(Map<String, String> m) {
        this.m = m;
    }

    String get(String key) {
        String v = m.get(key);
        if (v == null) {
            throw new IllegalArgumentException("Eticheta lipsa: " + key);
        }
        return v;
    }

    static ReportLabels of(String lang) {
        return "en".equals(lang) ? EN : RO;
    }

    private static final ReportLabels RO = new ReportLabels(Map.ofEntries(
            Map.entry("title", "CyberQuest – Raport de securitate a rețelei"),
            Map.entry("subtitle", "Scanarea %s · fișier: %s"),
            Map.entry("missing_cell", "—"),
            Map.entry("legend", "— = nu se poate determina din scanarea disponibilă (valoarea nu este înregistrată)."),
            Map.entry("status.done", "finalizată"),
            Map.entry("status.running", "în curs"),
            Map.entry("status.failed", "eșuată"),
            Map.entry("status.error", "eroare înregistrată"),
            Map.entry("source.import", "fișier importat"),
            Map.entry("source.live", "scanare live"),
            Map.entry("scope.source", "Sursa rezultatului"),
            Map.entry("scope.file", "Fișier"),
            Map.entry("scope.network", "Rețea înregistrată"),
            Map.entry("ports.ip", "IP"),
            Map.entry("ports.port", "Port/protocol"),
            Map.entry("ports.state", "Stare raportată"),
            Map.entry("ports.service", "Serviciu"),
            Map.entry("ports.product", "Produs"),
            Map.entry("ports.version", "Versiune"),
            Map.entry("ports.none", "fără porturi raportate"),
            Map.entry("finding.ip", "IP"),
            Map.entry("finding.port", "Port/protocol"),
            Map.entry("finding.device_level", "la nivel de dispozitiv (fără port)"),
            Map.entry("finding.severity", "Severitate (motor)"),
            Map.entry("finding.points", "Puncte (motor)"),
            Map.entry("finding.evidence_id", "ID dovadă"),
            Map.entry("finding.evidence_line", "Linia din XML"),
            Map.entry("finding.evidence", "Dovada din această scanare"),
            Map.entry("finding.rule_note", "Context educațional – descrierea regulii (nu este dovadă din această scanare)"),
            Map.entry("finding.rule_limits", "Limitele regulii (context educațional)"),
            Map.entry("missing_context", "Contextul educațional pentru acest cod nu este disponibil; constatarea rămâne cea înregistrată de motor."),
            Map.entry("risk.severity", "Severitate (motor)"),
            Map.entry("risk.count", "Constatări"),
            Map.entry("risk.points", "Puncte"),
            Map.entry("risk.priority", "Prioritatea selectată de motor"),
            Map.entry("risk.device", "Dispozitivul prioritar"),
            Map.entry("risk.first_fix", "Primul pas recomandat"),
            Map.entry("risk.no_priority", "Motorul nu a selectat un dispozitiv prioritar pentru această scanare."),
            Map.entry("remediation.steps", "Pași (conținut educațional)"),
            Map.entry("remediation.references", "Referințe"),
            Map.entry("remediation.general", "Recomandări generale (orientări educaționale, nu probleme observate)"),
            Map.entry("gaps.heading", "Lipsuri înregistrate în această scanare"),
            Map.entry("gaps.limits", "Limitele regulilor pentru codurile constatate"),
            Map.entry("gaps.network", "Rețeaua scanată nu este înregistrată în rezultat."),
            Map.entry("gaps.hostname", "Dispozitive fără nume de gazdă raportat: %d din %d."),
            Map.entry("gaps.vendor", "Dispozitive fără producător raportat: %d din %d."),
            Map.entry("gaps.mac", "Dispozitive fără adresă MAC raportată: %d din %d."),
            Map.entry("gaps.line", "Constatări fără linie localizată în XML: %d din %d."),
            Map.entry("gaps.ambiguous", "Porturi cu stare ambiguă raportată ca atare (ex. filtered, open|filtered): %d."),
            Map.entry("gaps.not_done", "Scanarea nu are un rezultat complet (stare: %s)."),
            Map.entry("disclaimer.heading", "Precizare obligatorie")));

    private static final ReportLabels EN = new ReportLabels(Map.ofEntries(
            Map.entry("title", "CyberQuest – Network Security Report"),
            Map.entry("subtitle", "Scan %s · file: %s"),
            Map.entry("missing_cell", "—"),
            Map.entry("legend", "— = cannot be determined from the available scan (value not recorded)."),
            Map.entry("status.done", "completed"),
            Map.entry("status.running", "running"),
            Map.entry("status.failed", "failed"),
            Map.entry("status.error", "recorded error"),
            Map.entry("source.import", "imported file"),
            Map.entry("source.live", "live scan"),
            Map.entry("scope.source", "Result source"),
            Map.entry("scope.file", "File"),
            Map.entry("scope.network", "Recorded network"),
            Map.entry("ports.ip", "IP"),
            Map.entry("ports.port", "Port/protocol"),
            Map.entry("ports.state", "Reported state"),
            Map.entry("ports.service", "Service"),
            Map.entry("ports.product", "Product"),
            Map.entry("ports.version", "Version"),
            Map.entry("ports.none", "no ports reported"),
            Map.entry("finding.ip", "IP"),
            Map.entry("finding.port", "Port/protocol"),
            Map.entry("finding.device_level", "device level (no port)"),
            Map.entry("finding.severity", "Severity (engine)"),
            Map.entry("finding.points", "Points (engine)"),
            Map.entry("finding.evidence_id", "Evidence ID"),
            Map.entry("finding.evidence_line", "XML line"),
            Map.entry("finding.evidence", "Evidence from this scan"),
            Map.entry("finding.rule_note", "Educational context – rule description (not evidence from this scan)"),
            Map.entry("finding.rule_limits", "Rule limitations (educational context)"),
            Map.entry("missing_context", "Educational context for this code is not available; the finding remains as recorded by the engine."),
            Map.entry("risk.severity", "Severity (engine)"),
            Map.entry("risk.count", "Findings"),
            Map.entry("risk.points", "Points"),
            Map.entry("risk.priority", "Priority selected by the engine"),
            Map.entry("risk.device", "Priority device"),
            Map.entry("risk.first_fix", "Recommended first step"),
            Map.entry("risk.no_priority", "The engine did not select a priority device for this scan."),
            Map.entry("remediation.steps", "Steps (educational content)"),
            Map.entry("remediation.references", "References"),
            Map.entry("remediation.general", "General recommendations (educational guidance, not observed issues)"),
            Map.entry("gaps.heading", "Gaps recorded in this scan"),
            Map.entry("gaps.limits", "Rule limitations for the detected codes"),
            Map.entry("gaps.network", "The scanned network is not recorded in the result."),
            Map.entry("gaps.hostname", "Devices without a reported host name: %d of %d."),
            Map.entry("gaps.vendor", "Devices without a reported vendor: %d of %d."),
            Map.entry("gaps.mac", "Devices without a reported MAC address: %d of %d."),
            Map.entry("gaps.line", "Findings without a located XML line: %d of %d."),
            Map.entry("gaps.ambiguous", "Ports with an ambiguous state reported as such (e.g. filtered, open|filtered): %d."),
            Map.entry("gaps.not_done", "The scan has no complete result (status: %s)."),
            Map.entry("disclaimer.heading", "Mandatory disclaimer")));
}
