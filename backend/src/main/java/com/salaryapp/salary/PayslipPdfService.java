package com.salaryapp.salary;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;

@Service
public class PayslipPdfService {
    public byte[] buildPdf(String employeeName, SalaryRun run) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document document = new Document();
            PdfWriter.getInstance(document, out);
            document.open();

            document.add(new Paragraph("Salary Slip", new Font(Font.HELVETICA, 18, Font.BOLD)));
            document.add(new Paragraph("Employee: " + employeeName));
            document.add(new Paragraph("Month: " + run.getYear() + "-" + String.format("%02d", run.getMonth())));
            document.add(new Paragraph("Per Day Salary: " + run.getPerDaySalary()));
            document.add(new Paragraph("Present Days: " + run.getPresentDays()));
            document.add(new Paragraph("Half Days: " + run.getHalfDays()));
            document.add(new Paragraph("Absent Days: " + run.getAbsentDays()));
            document.add(new Paragraph("Base Salary: " + run.getBaseSalary()));
            document.add(new Paragraph("Final Salary: " + run.getFinalSalary()));
            document.add(new Paragraph("Adjustments:"));
            for (SalaryAdjustment adjustment : run.getAdjustments()) {
                document.add(new Paragraph("- " + adjustment.getType() + " " + adjustment.getAmount() + " | " + adjustment.getNote()));
            }
            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Unable to generate PDF", e);
        }
    }
}
