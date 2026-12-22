package com.school.erp.fees;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.school.erp.school.School;
import com.school.erp.student.Student;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
public class PdfReceiptService {

    public byte[] generateFeeReceipt(School school, Student student, FeeInvoice invoice,
                                     Payment payment, List<FeeInvoiceItem> items) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(16, 39, 68));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(113, 128, 150));
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.BLACK);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.BLACK);

            doc.add(new Paragraph(school.getName(), titleFont));
            if (school.getAddress() != null) {
                doc.add(new Paragraph(school.getAddress(), subFont));
            }
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("OFFICIAL FEE PAYMENT RECEIPT", boldFont));
            doc.add(new Paragraph("Receipt No: " + payment.getReceiptNumber() + "   |   Invoice No: " + invoice.getInvoiceNumber(), normalFont));
            doc.add(new Paragraph("Student: " + student.getFullName() + " (" + student.getAdmissionNumber() + ")", normalFont));
            doc.add(new Paragraph("Billing Period: " + invoice.getBillingPeriod() + "   |   Method: " + payment.getPaymentMethod(), normalFont));
            doc.add(new Paragraph("Status: " + payment.getStatus() + "   |   Paid At: " + payment.getPaidAt(), normalFont));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.addCell(new PdfPCell(new Phrase("Fee Component", boldFont)));
            table.addCell(new PdfPCell(new Phrase("Amount", boldFont)));
            for (FeeInvoiceItem item : items) {
                table.addCell(new Phrase(item.getDescription(), normalFont));
                table.addCell(new Phrase(item.getAmount().toPlainString(), normalFont));
            }
            table.addCell(new Phrase("Discount / Scholarship", normalFont));
            table.addCell(new Phrase("-" + invoice.getDiscountAmount().add(invoice.getScholarshipAmount()).toPlainString(), normalFont));
            table.addCell(new Phrase("Amount Paid (This Receipt)", boldFont));
            table.addCell(new Phrase(payment.getAmount().toPlainString(), boldFont));
            doc.add(table);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("This is a system-generated receipt verified by the school ERP backend.", subFont));
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate PDF receipt", e);
        }
    }
}
