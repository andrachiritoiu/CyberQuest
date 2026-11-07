package ro.cyberquest.app.trace;

import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.ScanData;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Gaseste linia din XML-ul nmap care sustine un finding (Scan Trace, C7).
 *
 * <p>Motorul nu da numarul liniei, deci il cautam in XML-ul original: blocul {@code <host>} care contine
 * {@code addr="IP"}, apoi in acel bloc linia cu {@code portid="PORT"} si {@code protocol="PROTO"}.
 * Pentru un finding la nivel de dispozitiv (ex. UNKNOWN_DEVICE) linia este cea a adresei.
 * Daca nu gasim, linia ramane null; niciodata nu ghicim.
 */
public final class EvidenceLocator {

    private final String[] lines;

    public EvidenceLocator(String rawXml) {
        this.lines = rawXml == null ? new String[0] : rawXml.split("\\R", -1);
    }

    /** Completeaza evidence_line pentru fiecare finding. */
    public static ScanData withLines(ScanData data, String rawXml) {
        EvidenceLocator locator = new EvidenceLocator(rawXml);
        List<FindingView> out = new ArrayList<>(data.findings().size());
        for (FindingView f : data.findings()) {
            Integer line = locator.line(f.ip(), f.port(), f.protocol());
            out.add(new FindingView(f.ip(), f.port(), f.protocol(), f.code(), f.severity(), f.points(),
                    f.evidenceId(), line, f.evidence()));
        }
        return new ScanData(data.file(), data.network(), data.networkScore(), data.mostDangerous(),
                data.firstFixCode(), data.devices(), out);
    }

    /** Numarul liniei (de la 1) sau null. */
    public Integer line(String ip, Integer port, String protocol) {
        if (ip == null) {
            return null;
        }
        Pattern address = attr("addr", ip);
        Pattern portId = port == null ? null : attr("portid", String.valueOf(port));
        Pattern proto = protocol == null ? null : attr("protocol", protocol);
        for (int i = 0; i < lines.length; i++) {
            if (!address.matcher(lines[i]).find()) {
                continue;
            }
            if (portId == null) {
                return i + 1;
            }
            // Cautam portul doar in blocul <host> ... </host> care contine adresa.
            int start = i;
            while (start > 0 && !HOST_OPEN.matcher(lines[start]).find()) {
                start--;
            }
            int end = i;
            while (end < lines.length - 1 && !lines[end].contains("</host>")) {
                end++;
            }
            for (int j = start; j <= end; j++) {
                if (portId.matcher(lines[j]).find() && (proto == null || proto.matcher(lines[j]).find())) {
                    return j + 1;
                }
            }
        }
        return null;
    }

    /** Textul liniei (taiat), pentru afisare ca text in Enterprise. */
    public String excerpt(Integer line) {
        if (line == null || line < 1 || line > lines.length) {
            return null;
        }
        String s = lines[line - 1].strip();
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }

    /** {@code <host>} sau {@code <host ...>}, dar nu {@code <hostnames>}, {@code <hostname>}, {@code <hosthint>}. */
    private static final Pattern HOST_OPEN = Pattern.compile("<host[\\s>]");

    private static Pattern attr(String name, String value) {
        return Pattern.compile("\\b" + name + "\\s*=\\s*([\"'])" + Pattern.quote(value) + "\\1");
    }
}
