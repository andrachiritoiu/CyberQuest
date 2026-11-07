package ro.cyberquest.app.report;

import org.springframework.stereotype.Component;
import ro.cyberquest.app.content.ExplanationService;
import ro.cyberquest.app.content.ExplanationService.EnterpriseNote;
import ro.cyberquest.app.content.ExplanationService.Explanation;
import ro.cyberquest.app.model.DeviceView;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.PortView;
import ro.cyberquest.app.model.ScanRecord;
import ro.cyberquest.app.report.ReportContent.Localized;
import ro.cyberquest.app.report.ReportContent.Section;
import ro.cyberquest.app.report.ReportDocument.Block;
import ro.cyberquest.app.report.ReportDocument.Bullets;
import ro.cyberquest.app.report.ReportDocument.KeyValues;
import ro.cyberquest.app.report.ReportDocument.SectionBlock;
import ro.cyberquest.app.report.ReportDocument.Table;
import ro.cyberquest.app.report.ReportDocument.Text;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Construieste raportul (C9) dupa contractul E8 (content/REPORT.md), doar din scanarea selectata:
 * <ul>
 *   <li>cele 6 sectiuni, in ordine, intr-o singura limba; avertismentul obligatoriu mereu prezent;</li>
 *   <li>valorile lipsa nu se inventeaza: tokenul primeste empty_state-ul sectiunii, celula din tabel "—";
 *       un 0 disponibil ramane 0 (nu inseamna "lipsa");</li>
 *   <li>scanare ne-finalizata (running/failed): sectiunile arata empty_state, fara scor sau numaratori;</li>
 *   <li>findings, severitati, puncte si prioritatea vin exact din rezultatul salvat (fara recalculare);</li>
 *   <li>textele educationale (explanations.json) se leaga doar dupa codul constatat si sunt etichetate separat;</li>
 *   <li>tokenurile se rezolva doar din lista declarata; un token necunoscut nu ramane niciodata vizibil.</li>
 * </ul>
 */
@Component
public class ReportBuilder {

    private static final Pattern TOKEN = Pattern.compile("\\{\\{\\s*([a-z_]+)\\s*}}");
    private static final Set<String> ROW_TOKENS = Set.of("scope_details", "observed_ports", "finding_rows",
            "risk_summary", "remediation_rows", "evidence_gaps");
    private static final List<String> SEVERITY_ORDER = List.of("high", "medium", "low", "info");

    private final ReportContent content;
    private final ExplanationService explanations;

    public ReportBuilder(ReportContent content, ExplanationService explanations) {
        this.content = content;
        this.explanations = explanations;
    }

    public ReportDocument build(ScanRecord scan, String language) {
        String lang = "en".equals(language) ? "en" : "ro";
        Localized texts = content.load(lang);
        ReportLabels l = ReportLabels.of(lang);
        boolean done = ScanRecord.DONE.equals(scan.status());

        List<SectionBlock> sections = new ArrayList<>();
        for (Section s : texts.sections()) {
            List<Block> blocks;
            if (!done) {
                blocks = incomplete(s, scan, l);
            } else if (scan.findings().isEmpty() && s.noFindings() != null) {
                blocks = new ArrayList<>(List.of(new Text(s.noFindings())));
            } else {
                blocks = fill(s, scan, lang, l);
            }
            if ("recommended_remediation_actions".equals(s.id()) && !s.generalRecommendations().isEmpty()) {
                blocks.add(new Bullets(l.get("remediation.general"), s.generalRecommendations()));
            }
            sections.add(new SectionBlock(s.id(), s.title(), s.introduction(), blocks));
        }

        String subtitle = String.format(Locale.ROOT, l.get("subtitle"), scan.scanId(),
                scan.file() == null ? l.get("missing_cell") : clean(scan.file()));
        return new ReportDocument(lang, l.get("title"), subtitle, sections, l.get("disclaimer.heading"),
                texts.disclaimer());
    }

    /** Scanare fara rezultat complet: doar identitatea si empty_state, fara valori derivate din lipsa datelor. */
    private List<Block> incomplete(Section s, ScanRecord scan, ReportLabels l) {
        List<Block> blocks = new ArrayList<>();
        if ("executive_summary".equals(s.id())) {
            blocks.add(new Text("#" + scan.scanId() + " · " + status(scan, l)));
        }
        blocks.add(new Text(s.emptyState()));
        if ("limitations_compliance_disclaimer".equals(s.id())) {
            blocks.add(new Bullets(l.get("gaps.heading"),
                    List.of(String.format(Locale.ROOT, l.get("gaps.not_done"), status(scan, l)))));
        }
        return blocks;
    }

    /** Completeaza template-ul sectiunii, linie cu linie. */
    private List<Block> fill(Section s, ScanRecord scan, String lang, ReportLabels l) {
        List<Block> blocks = new ArrayList<>();
        StringBuilder text = new StringBuilder();
        String missing = firstSentence(s.emptyState());
        for (String line : (s.template() == null ? "" : s.template()).split("\n", -1)) {
            Matcher only = TOKEN.matcher(line.strip());
            if (only.matches() && ROW_TOKENS.contains(only.group(1))) {
                flush(text, blocks);
                List<Block> rows = rows(only.group(1), scan, lang, l);
                if (rows.isEmpty()) {
                    blocks.add(new Text(s.emptyState()));
                } else {
                    blocks.addAll(rows);
                }
                continue;
            }
            Matcher m = TOKEN.matcher(line);
            StringBuilder out = new StringBuilder();
            while (m.find()) {
                String value = scalar(m.group(1), scan, l);
                m.appendReplacement(out, Matcher.quoteReplacement(value == null ? missing : value));
            }
            m.appendTail(out);
            if (!text.isEmpty()) {
                text.append('\n');
            }
            text.append(out);
        }
        flush(text, blocks);
        return blocks;
    }

    /** Valori simple, doar din ScanRecord. null = lipsa (nu 0). */
    private static String scalar(String token, ScanRecord scan, ReportLabels l) {
        return switch (token) {
            case "scan_id" -> String.valueOf(scan.scanId());
            case "scan_status" -> status(scan, l);
            case "scan_created_at" -> scan.createdAt();
            case "device_count" -> String.valueOf(scan.devices().size());
            case "finding_count" -> String.valueOf(scan.findings().size());
            case "network_score" -> scan.networkScore() == null ? null : String.valueOf(scan.networkScore());
            default -> null; // token nedeclarat sau de tip rows intr-o linie de text: nu il afisam brut
        };
    }

    private List<Block> rows(String token, ScanRecord scan, String lang, ReportLabels l) {
        return switch (token) {
            case "scope_details" -> List.of(new KeyValues(null, List.of(
                    pair(l.get("scope.source"), scan.source() == null ? null : l.get("source." + scan.source())),
                    pair(l.get("scope.file"), scan.file()),
                    pair(l.get("scope.network"), scan.network())).stream().map(p -> cells(p, l)).toList()));
            case "observed_ports" -> observedPorts(scan, l);
            case "finding_rows" -> findingRows(scan, lang, l);
            case "risk_summary" -> riskSummary(scan, lang, l);
            case "remediation_rows" -> remediationRows(scan, lang, l);
            case "evidence_gaps" -> evidenceGaps(scan, lang, l);
            default -> List.of();
        };
    }

    private static List<Block> observedPorts(ScanRecord scan, ReportLabels l) {
        if (scan.devices().isEmpty()) {
            return List.of();
        }
        List<List<String>> rows = new ArrayList<>();
        for (DeviceView d : scan.devices()) {
            if (d.ports().isEmpty()) {
                rows.add(List.of(cell(d.ip(), l), l.get("ports.none"), dash(l), dash(l), dash(l), dash(l)));
            }
            for (PortView p : d.ports()) {
                rows.add(List.of(cell(d.ip(), l), p.port() + "/" + cell(p.protocol(), l), cell(p.state(), l),
                        cell(p.service(), l), cell(p.product(), l), cell(p.version(), l)));
            }
        }
        return List.of(new Table(List.of(l.get("ports.ip"), l.get("ports.port"), l.get("ports.state"),
                l.get("ports.service"), l.get("ports.product"), l.get("ports.version")), rows, l.get("legend")));
    }

    private List<Block> findingRows(ScanRecord scan, String lang, ReportLabels l) {
        List<Block> out = new ArrayList<>();
        for (FindingView f : scan.findings()) {
            List<List<String>> pairs = new ArrayList<>();
            pairs.add(List.of(l.get("finding.ip"), cell(f.ip(), l)));
            pairs.add(List.of(l.get("finding.port"), portLabel(f, l)));
            pairs.add(List.of(l.get("finding.severity"), cell(f.severity(), l)));
            pairs.add(List.of(l.get("finding.points"), String.valueOf(f.points())));
            pairs.add(List.of(l.get("finding.evidence_id"), cell(f.evidenceId(), l)));
            pairs.add(List.of(l.get("finding.evidence_line"),
                    f.evidenceLine() == null ? dash(l) : String.valueOf(f.evidenceLine())));
            pairs.add(List.of(l.get("finding.evidence"), cell(f.evidence(), l)));
            Optional<EnterpriseNote> note = explanations.enterprise(f.code(), lang);
            if (note.isPresent()) {
                if (note.get().technicalNote() != null) {
                    pairs.add(List.of(l.get("finding.rule_note"), note.get().technicalNote()));
                }
                if (note.get().limitations() != null) {
                    pairs.add(List.of(l.get("finding.rule_limits"), note.get().limitations()));
                }
            } else {
                pairs.add(List.of(l.get("finding.rule_note"), l.get("missing_context")));
            }
            out.add(new KeyValues(f.code() + " – " + titleOf(f.code(), lang), pairs));
        }
        return out;
    }

    private List<Block> riskSummary(ScanRecord scan, String lang, ReportLabels l) {
        Map<String, int[]> bySeverity = new LinkedHashMap<>();
        for (String s : SEVERITY_ORDER) {
            bySeverity.put(s, new int[2]);
        }
        for (FindingView f : scan.findings()) {
            String s = f.severity() == null ? dash(l) : f.severity().toLowerCase(Locale.ROOT);
            int[] c = bySeverity.computeIfAbsent(s, k -> new int[2]);
            c[0]++;
            c[1] += f.points();
        }
        List<List<String>> rows = new ArrayList<>();
        bySeverity.forEach((sev, c) -> {
            if (c[0] > 0) {
                rows.add(List.of(sev, String.valueOf(c[0]), String.valueOf(c[1])));
            }
        });
        List<Block> out = new ArrayList<>();
        out.add(new Table(List.of(l.get("risk.severity"), l.get("risk.count"), l.get("risk.points")), rows, null));
        if (scan.mostDangerous() == null) {
            out.add(new Text(l.get("risk.no_priority")));
        } else {
            String fix = scan.firstFixCode() == null ? dash(l) : scan.firstFixCode() + " – " + titleOf(scan.firstFixCode(), lang);
            out.add(new KeyValues(l.get("risk.priority"), List.of(
                    List.of(l.get("risk.device"), cell(scan.mostDangerous().ip(), l)),
                    List.of(l.get("risk.first_fix"), fix))));
        }
        return out;
    }

    private List<Block> remediationRows(ScanRecord scan, String lang, ReportLabels l) {
        // Doar codurile constatate in aceasta scanare, cele mai grave primele (puncte, apoi cod).
        Map<String, Integer> codes = new LinkedHashMap<>();
        scan.findings().stream()
                .sorted((a, b) -> a.points() != b.points() ? Integer.compare(b.points(), a.points())
                        : String.valueOf(a.code()).compareTo(String.valueOf(b.code())))
                .forEach(f -> codes.putIfAbsent(f.code(), f.points()));
        List<Block> out = new ArrayList<>();
        for (String code : codes.keySet()) {
            Optional<Explanation> e = explanations.find(code, lang);
            Optional<EnterpriseNote> note = explanations.enterprise(code, lang);
            if (e.isEmpty() && note.isEmpty()) {
                out.add(new KeyValues(code, List.of(List.of(l.get("remediation.steps"), l.get("missing_context")))));
                continue;
            }
            String heading = code + " – " + e.map(Explanation::title).orElse(code);
            if (e.isPresent() && !e.get().steps().isEmpty()) {
                out.add(new Bullets(heading + " · " + l.get("remediation.steps"), e.get().steps()));
            } else {
                out.add(new KeyValues(heading, List.of(List.of(l.get("remediation.steps"), l.get("missing_context")))));
            }
            if (e.isPresent() && !e.get().references().isEmpty()) {
                out.add(new Bullets(l.get("remediation.references"), e.get().references()));
            }
            if (note.isPresent() && note.get().technicalNote() != null) {
                out.add(new KeyValues(null, List.of(List.of(l.get("finding.rule_note"), note.get().technicalNote()))));
            }
        }
        return out;
    }

    private List<Block> evidenceGaps(ScanRecord scan, String lang, ReportLabels l) {
        List<String> gaps = new ArrayList<>();
        int devices = scan.devices().size();
        if (scan.network() == null) {
            gaps.add(l.get("gaps.network"));
        }
        long noHost = scan.devices().stream().filter(d -> blank(d.hostname())).count();
        long noVendor = scan.devices().stream().filter(d -> blank(d.vendor())).count();
        long noMac = scan.devices().stream().filter(d -> blank(d.macMasked())).count();
        if (noHost > 0) {
            gaps.add(String.format(Locale.ROOT, l.get("gaps.hostname"), noHost, devices));
        }
        if (noVendor > 0) {
            gaps.add(String.format(Locale.ROOT, l.get("gaps.vendor"), noVendor, devices));
        }
        if (noMac > 0) {
            gaps.add(String.format(Locale.ROOT, l.get("gaps.mac"), noMac, devices));
        }
        long noLine = scan.findings().stream().filter(f -> f.evidenceLine() == null).count();
        if (noLine > 0) {
            gaps.add(String.format(Locale.ROOT, l.get("gaps.line"), noLine, scan.findings().size()));
        }
        long ambiguous = scan.devices().stream().flatMap(d -> d.ports().stream())
                .filter(p -> p.state() != null && !"open".equals(p.state()) && !"closed".equals(p.state())).count();
        if (ambiguous > 0) {
            gaps.add(String.format(Locale.ROOT, l.get("gaps.ambiguous"), ambiguous));
        }

        List<String> limits = new ArrayList<>();
        Set<String> seen = new LinkedHashSet<>();
        for (FindingView f : scan.findings()) {
            if (seen.add(f.code())) {
                explanations.enterprise(f.code(), lang).map(EnterpriseNote::limitations)
                        .ifPresent(text -> limits.add(f.code() + ": " + text));
            }
        }
        List<Block> out = new ArrayList<>();
        if (!gaps.isEmpty()) {
            out.add(new Bullets(l.get("gaps.heading"), gaps));
        }
        if (!limits.isEmpty()) {
            out.add(new Bullets(l.get("gaps.limits"), limits));
        }
        return out;
    }

    private String titleOf(String code, String lang) {
        return explanations.find(code, lang).map(Explanation::title).orElse(code);
    }

    private static String status(ScanRecord scan, ReportLabels l) {
        String s = scan.status() == null ? "" : scan.status();
        String label = switch (s) {
            case ScanRecord.DONE -> l.get("status.done");
            case ScanRecord.RUNNING -> l.get("status.running");
            case ScanRecord.FAILED -> l.get("status.failed");
            default -> clean(s);
        };
        return scan.error() == null ? label : label + " (" + l.get("status.error") + ": " + clean(scan.error()) + ")";
    }

    private static String portLabel(FindingView f, ReportLabels l) {
        if (f.port() == null) {
            return l.get("finding.device_level");
        }
        return f.port() + "/" + (f.protocol() == null ? dash(l) : f.protocol());
    }

    private static List<String> pair(String label, String value) {
        List<String> p = new ArrayList<>();
        p.add(label);
        p.add(value);
        return p;
    }

    private static List<String> cells(List<String> p, ReportLabels l) {
        return List.of(p.get(0), cell(p.get(1), l));
    }

    private static String cell(String value, ReportLabels l) {
        return blank(value) ? dash(l) : clean(value);
    }

    private static String dash(ReportLabels l) {
        return l.get("missing_cell");
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    /** Text nesigur din fisier: fara caractere de control (afisat doar ca text). */
    static String clean(String s) {
        return s == null ? null : s.replaceAll("[\\p{Cntrl}&&[^\n\t]]", "");
    }

    private static String firstSentence(String s) {
        if (s == null) {
            return "—";
        }
        int dot = s.indexOf(". ");
        return dot < 0 ? s : s.substring(0, dot + 1);
    }

    private static void flush(StringBuilder text, List<Block> blocks) {
        if (!text.isEmpty() && !text.toString().isBlank()) {
            blocks.add(new Text(text.toString()));
        }
        text.setLength(0);
    }
}
