package ro.cyberquest.app.report;

import java.util.List;

/**
 * Raportul gata de desenat, intr-o singura limba. Doar text: niciun camp nu se interpreteaza ca markup.
 * Separat de PDF ca regulile de continut (E8) sa fie testate fara a citi un PDF.
 */
public record ReportDocument(String lang, String title, String subtitle, List<SectionBlock> sections,
                             String disclaimerHeading, String disclaimer) {

    public record SectionBlock(String id, String title, String introduction, List<Block> blocks) {
    }

    public sealed interface Block permits Text, Table, KeyValues, Bullets {
    }

    /** Linii de text simplu. */
    public record Text(String text) implements Block {
    }

    /** Tabel; celulele lipsa sunt "—", explicat in {@code legend}. */
    public record Table(List<String> headers, List<List<String>> rows, String legend) implements Block {
    }

    /** Un grup de perechi eticheta/valoare, cu titlu (ex. o constatare). */
    public record KeyValues(String heading, List<List<String>> pairs) implements Block {
    }

    /** Lista cu titlu (ex. pasi, referinte, recomandari generale). */
    public record Bullets(String heading, List<String> items) implements Block {
    }
}
