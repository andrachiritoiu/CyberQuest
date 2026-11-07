package ro.cyberquest.app.analysis;

import com.cyberquest.engine.analysis.DetectionRule;
import com.cyberquest.engine.analysis.OfficialDetectionRules;
import com.cyberquest.engine.export.IpOrder;
import ro.cyberquest.app.model.FindingView;
import ro.cyberquest.app.model.MostDangerous;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Raspunsul pentru cardul principal: cel mai periculos dispozitiv si primul pas.
 *
 * <p>TODO(B6): alegere PROVIZORIE pana cand motorul calculeaza most_dangerous. Se inlocuieste aici,
 * fara alte schimbari in aplicatie. Reguli deterministe, doar din punctele date de motor:
 * <ol>
 *   <li>dispozitivul cu cele mai multe puncte pierdute (suma findings);</li>
 *   <li>egalitate: cel cu cel mai grav finding (puncte maxime);</li>
 *   <li>egalitate: IP-ul cel mai mic numeric.</li>
 * </ol>
 * Primul pas = finding-ul acelui dispozitiv cu cele mai multe puncte; la egalitate, ordinea din catalogul
 * oficial, apoi portul. Fara findings cu puncte (doar SSH_OPEN sau nimic) raspunsul este null.
 */
public final class PriorityPicker {

    private static final Map<String, Integer> CATALOG_ORDER = new LinkedHashMap<>();

    static {
        List<DetectionRule> rules = OfficialDetectionRules.all();
        for (int i = 0; i < rules.size(); i++) {
            CATALOG_ORDER.put(((OfficialDetectionRules) rules.get(i)).name(), i);
        }
    }

    private static final Comparator<FindingView> FIX_ORDER = Comparator
            .comparingInt(FindingView::points).reversed()
            .thenComparingInt(f -> CATALOG_ORDER.getOrDefault(f.code(), Integer.MAX_VALUE))
            .thenComparing(FindingView::port, Comparator.nullsFirst(Comparator.naturalOrder()));

    private PriorityPicker() {
    }

    public static MostDangerous pick(List<FindingView> findings) {
        Map<String, Integer> total = new LinkedHashMap<>();
        Map<String, Integer> worst = new LinkedHashMap<>();
        for (FindingView f : findings) {
            if (f.points() <= 0 || f.ip() == null) {
                continue;
            }
            total.merge(f.ip(), f.points(), Integer::sum);
            worst.merge(f.ip(), f.points(), Math::max);
        }
        if (total.isEmpty()) {
            return null;
        }
        String ip = total.keySet().stream()
                .min(Comparator.<String>comparingInt(total::get).reversed()
                        .thenComparing(Comparator.<String>comparingInt(worst::get).reversed())
                        .thenComparing(IpOrder.COMPARATOR))
                .orElseThrow();
        FindingView first = findings.stream()
                .filter(f -> ip.equals(f.ip()) && f.points() > 0)
                .min(FIX_ORDER)
                .orElseThrow();
        return new MostDangerous(ip, first.code());
    }
}
