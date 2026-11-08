package ro.cyberquest.app.report;

import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import ro.cyberquest.app.report.ReportDocument.Block;
import ro.cyberquest.app.report.ReportDocument.Bullets;
import ro.cyberquest.app.report.ReportDocument.KeyValues;
import ro.cyberquest.app.report.ReportDocument.SectionBlock;
import ro.cyberquest.app.report.ReportDocument.Table;
import ro.cyberquest.app.report.ReportDocument.Text;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;

/**
 * Deseneaza {@link ReportDocument} ca PDF local cu OpenPDF (C9). Fontul DejaVuSans este inclus in jar
 * (Helvetica, implicit, nu are ă ș ț). Tot continutul intra ca text simplu: nimic nu se interpreteaza ca
 * markup, nu se incarca URL-uri sau resurse externe.
 */
@Service
public class PdfReportService {

    private static final Color BORDER = new Color(0x33, 0x33, 0x33);
    private static final Color HEADER_BG = new Color(0xE8, 0xEC, 0xF2);
    private static final Color DISCLAIMER_BG = new Color(0xFF, 0xF8, 0xE1);

    private final BaseFont regular;
    private final BaseFont bold;

    public PdfReportService() {
        this.regular = font("fonts/DejaVuSans.ttf");
        this.bold = font("fonts/DejaVuSans-Bold.ttf");
    }

    public byte[] render(ReportDocument doc) {
        Font title = new Font(bold, 16);
        Font subtitle = new Font(regular, 10, Font.NORMAL, Color.DARK_GRAY);
        Font h2 = new Font(bold, 13);
        Font h3 = new Font(bold, 10.5f);
        Font body = new Font(regular, 10);
        Font small = new Font(regular, 8.5f, Font.NORMAL, Color.DARK_GRAY);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document pdf = new Document(PageSize.A4, 42, 42, 48, 48);
        try {
            PdfWriter.getInstance(pdf, out);
            pdf.addTitle(doc.title());
            pdf.addCreator("CyberQuest");
            pdf.open();

            pdf.add(new Paragraph(doc.title(), title));
            Paragraph sub = new Paragraph(doc.subtitle(), subtitle);
            sub.setSpacingAfter(10);
            pdf.add(sub);

            int n = 1;
            for (SectionBlock s : doc.sections()) {
                Paragraph heading = new Paragraph(n++ + ". " + s.title(), h2);
                heading.setSpacingBefore(12);
                heading.setSpacingAfter(4);
                pdf.add(heading);
                if (s.introduction() != null) {
                    Paragraph intro = new Paragraph(s.introduction(), small);
                    intro.setSpacingAfter(6);
                    pdf.add(intro);
                }
                for (Block b : s.blocks()) {
                    add(pdf, b, h3, body, small);
                }
                if ("limitations_compliance_disclaimer".equals(s.id())) {
                    pdf.add(disclaimer(doc, h3, body));
                }
            }
            pdf.close();
        } catch (DocumentException e) {
            throw new IllegalStateException("Raportul PDF nu a putut fi generat", e);
        }
        return out.toByteArray();
    }

    private void add(Document pdf, Block b, Font h3, Font body, Font small) throws DocumentException {
        switch (b) {
            case Text t -> {
                for (String line : t.text().split("\n", -1)) {
                    Paragraph p = new Paragraph(line, body);
                    p.setSpacingAfter(2);
                    pdf.add(p);
                }
            }
            case Table t -> {
                PdfPTable table = new PdfPTable(t.headers().size());
                table.setWidthPercentage(100);
                table.setSpacingBefore(4);
                table.setSpacingAfter(4);
                table.setHeaderRows(1);
                for (String h : t.headers()) {
                    PdfPCell c = new PdfPCell(new Phrase(h, h3));
                    c.setBackgroundColor(HEADER_BG);
                    c.setPadding(4);
                    table.addCell(c);
                }
                for (List<String> row : t.rows()) {
                    for (String v : row) {
                        PdfPCell c = new PdfPCell(new Phrase(v, small));
                        c.setPadding(3);
                        table.addCell(c);
                    }
                }
                pdf.add(table);
                if (t.legend() != null) {
                    pdf.add(new Paragraph(t.legend(), small));
                }
            }
            case KeyValues kv -> {
                if (kv.heading() != null) {
                    Paragraph p = new Paragraph(kv.heading(), h3);
                    p.setSpacingBefore(6);
                    pdf.add(p);
                }
                PdfPTable table = new PdfPTable(new float[]{32, 68});
                table.setWidthPercentage(100);
                table.setSpacingBefore(2);
                table.setSpacingAfter(4);
                for (List<String> pair : kv.pairs()) {
                    PdfPCell k = new PdfPCell(new Phrase(pair.get(0), small));
                    k.setBackgroundColor(HEADER_BG);
                    k.setPadding(3);
                    PdfPCell v = new PdfPCell(new Phrase(pair.get(1), body));
                    v.setPadding(3);
                    table.addCell(k);
                    table.addCell(v);
                }
                pdf.add(table);
            }
            case Bullets bl -> {
                if (bl.heading() != null) {
                    Paragraph p = new Paragraph(bl.heading(), h3);
                    p.setSpacingBefore(6);
                    pdf.add(p);
                }
                for (String item : bl.items()) {
                    Paragraph p = new Paragraph();
                    p.add(new Chunk("• ", body));
                    p.add(new Chunk(item, body));
                    p.setIndentationLeft(10);
                    p.setFirstLineIndent(-8);
                    pdf.add(p);
                }
            }
        }
    }

    /** Avertismentul obligatoriu: caseta cu chenar si fundal, text normal (nu nota de subsol). */
    private PdfPTable disclaimer(ReportDocument doc, Font h3, Font body) {
        PdfPTable box = new PdfPTable(1);
        box.setWidthPercentage(100);
        box.setSpacingBefore(10);
        PdfPCell cell = new PdfPCell();
        cell.setBorderColor(BORDER);
        cell.setBorderWidth(1.5f);
        cell.setBackgroundColor(DISCLAIMER_BG);
        cell.setPadding(10);
        cell.addElement(new Paragraph(doc.disclaimerHeading(), h3));
        for (String para : doc.disclaimer().split("\n\n")) {
            Paragraph p = new Paragraph(para.replace('\n', ' '), body);
            p.setSpacingBefore(4);
            p.setAlignment(Element.ALIGN_LEFT);
            cell.addElement(p);
        }
        box.addCell(cell);
        return box;
    }

    private static BaseFont font(String classpath) {
        try {
            byte[] bytes = new ClassPathResource(classpath).getContentAsByteArray();
            return BaseFont.createFont(classpath.substring(classpath.lastIndexOf('/') + 1), BaseFont.IDENTITY_H,
                    BaseFont.EMBEDDED, true, bytes, null);
        } catch (IOException e) {
            throw new UncheckedIOException("Fontul " + classpath + " lipseste", e);
        } catch (DocumentException e) {
            throw new IllegalStateException("Fontul " + classpath + " nu poate fi incarcat", e);
        }
    }
}
