package com.school.erp.payroll;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import com.school.erp.security.UserPrincipal;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Month;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PayrollService {

    private final SalaryStructureRepository salaryRepository;
    private final PayrollRunRepository runRepository;
    private final PayrollItemRepository itemRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final SchoolService schoolService;

    public PayrollService(SalaryStructureRepository salaryRepository,
                          PayrollRunRepository runRepository,
                          PayrollItemRepository itemRepository,
                          StaffRepository staffRepository,
                          UserRepository userRepository,
                          SchoolService schoolService) {
        this.salaryRepository = salaryRepository;
        this.runRepository = runRepository;
        this.itemRepository = itemRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.schoolService = schoolService;
    }

    @Transactional(readOnly = true)
    public List<SalaryStructure> listSalaryStructures(UUID schoolId) {
        return salaryRepository.findBySchoolId(schoolId);
    }

    @Transactional
    public SalaryStructure upsertSalaryStructure(UUID schoolId, SalaryStructureDto dto) {
        staffRepository.findById(dto.staffId())
                .filter(s -> s.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found"));
        SalaryStructure ss = salaryRepository.findByStaffId(dto.staffId()).orElseGet(() -> {
            SalaryStructure created = new SalaryStructure();
            created.setSchoolId(schoolId);
            created.setStaffId(dto.staffId());
            return created;
        });
        ss.setBasicSalary(dto.basicSalary());
        ss.setHraAllowance(nz(dto.hraAllowance()));
        ss.setTransportAllowance(nz(dto.transportAllowance()));
        ss.setOtherAllowances(nz(dto.otherAllowances()));
        ss.setPfDeduction(nz(dto.pfDeduction()));
        ss.setTaxDeduction(nz(dto.taxDeduction()));
        ss.setOtherDeductions(nz(dto.otherDeductions()));
        ss.setBankAccountMasked(dto.bankAccountMasked());
        ss.setEffectiveFrom(dto.effectiveFrom() != null ? dto.effectiveFrom() : LocalDate.now());
        return salaryRepository.save(ss);
    }

    @Transactional
    public PayrollRunDetailDto runMonthlyPayroll(UserPrincipal principal, int month, int year) {
        runRepository.findBySchoolIdAndPayMonthAndPayYear(principal.getSchoolId(), month, year)
                .ifPresent(r -> { throw new BusinessRuleException("Payroll already processed for " + month + "/" + year); });

        List<SalaryStructure> structures = salaryRepository.findBySchoolId(principal.getSchoolId());
        if (structures.isEmpty()) {
            throw new BusinessRuleException("Configure at least one staff salary structure before running payroll");
        }

        PayrollRun run = new PayrollRun();
        run.setSchoolId(principal.getSchoolId());
        run.setPayMonth(month);
        run.setPayYear(year);
        run.setStatus("PROCESSED");
        run.setProcessedBy(principal.getUserId());
        run.setProcessedAt(Instant.now());
        PayrollRun savedRun = runRepository.save(run);

        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalDed = BigDecimal.ZERO;
        BigDecimal totalNet = BigDecimal.ZERO;

        for (SalaryStructure ss : structures) {
            BigDecimal allowances = ss.getHraAllowance().add(ss.getTransportAllowance()).add(ss.getOtherAllowances());
            BigDecimal gross = ss.getBasicSalary().add(allowances);
            BigDecimal deductions = ss.getPfDeduction().add(ss.getTaxDeduction()).add(ss.getOtherDeductions());
            BigDecimal net = gross.subtract(deductions).max(BigDecimal.ZERO);

            PayrollItem item = new PayrollItem();
            item.setPayrollRunId(savedRun.getId());
            item.setStaffId(ss.getStaffId());
            item.setGrossSalary(gross);
            item.setTotalAllowances(allowances);
            item.setTotalDeductions(deductions);
            item.setNetSalary(net);
            item.setWorkingDays(26);
            item.setPresentDays(26);
            item.setStatus("PAID");
            item.setPayslipNumber("PAY-" + year + String.format("%02d", month) + "-" + ss.getStaffId().toString().substring(0, 6).toUpperCase());
            itemRepository.save(item);

            totalGross = totalGross.add(gross);
            totalDed = totalDed.add(deductions);
            totalNet = totalNet.add(net);
        }

        savedRun.setTotalGross(totalGross);
        savedRun.setTotalDeductions(totalDed);
        savedRun.setTotalNet(totalNet);
        savedRun = runRepository.save(savedRun);
        return new PayrollRunDetailDto(savedRun, itemRepository.findByPayrollRunId(savedRun.getId()));
    }

    @Transactional(readOnly = true)
    public List<PayrollRun> listRuns(UUID schoolId) {
        return runRepository.findBySchoolIdOrderByPayYearDescPayMonthDesc(schoolId);
    }

    @Transactional(readOnly = true)
    public List<PayrollItem> listRunItems(UUID runId) {
        return itemRepository.findByPayrollRunId(runId);
    }

    @Transactional(readOnly = true)
    public List<PayrollItem> myPayslips(UserPrincipal principal) {
        Staff staff = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId()).orElse(null);
        return staff == null ? List.of() : itemRepository.findByStaffId(staff.getId());
    }

    @Transactional(readOnly = true)
    public MySalarySummaryDto mySalarySummary(UserPrincipal principal) {
        Staff staff = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new UnauthorizedAccessException("Staff profile required to access salary details"));
        SalaryStructure structure = salaryRepository.findByStaffId(staff.getId()).orElse(null);
        List<PayrollItem> items = itemRepository.findByStaffId(staff.getId());
        Map<UUID, PayrollRun> runMap = items.isEmpty()
                ? Map.of()
                : runRepository.findAllById(items.stream().map(PayrollItem::getPayrollRunId).distinct().toList())
                        .stream().collect(Collectors.toMap(PayrollRun::getId, r -> r));

        List<PayslipViewDto> payslips = items.stream()
                .map(item -> {
                    PayrollRun run = runMap.get(item.getPayrollRunId());
                    int m = run != null ? run.getPayMonth() : 0;
                    int y = run != null ? run.getPayYear() : 0;
                    String label = m >= 1 && m <= 12
                            ? Month.of(m).name().substring(0, 1) + Month.of(m).name().substring(1).toLowerCase() + " " + y
                            : "Period";
                    return new PayslipViewDto(
                            item.getId(),
                            item.getPayslipNumber(),
                            m,
                            y,
                            label,
                            item.getGrossSalary(),
                            item.getTotalAllowances(),
                            item.getTotalDeductions(),
                            item.getNetSalary(),
                            item.getWorkingDays(),
                            item.getPresentDays(),
                            item.getStatus(),
                            run != null ? run.getProcessedAt() : null
                    );
                })
                .sorted(Comparator.comparingInt(PayslipViewDto::payYear).reversed()
                        .thenComparingInt(PayslipViewDto::payMonth).reversed())
                .toList();

        BigDecimal totalYtdNet = payslips.stream().map(PayslipViewDto::netSalary).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal latestNet = payslips.isEmpty() ? BigDecimal.ZERO : payslips.get(0).netSalary();
        String fullName = staff.getUserId() != null
                ? userRepository.findById(staff.getUserId()).map(User::getFullName).orElse(principal.getFullName())
                : principal.getFullName();

        return new MySalarySummaryDto(
                staff.getId(),
                staff.getEmployeeCode(),
                fullName,
                staff.getDesignation(),
                structure,
                latestNet,
                totalYtdNet,
                payslips
        );
    }

    @Transactional(readOnly = true)
    public byte[] generateMyPayslipPdf(UserPrincipal principal, UUID itemId) {
        Staff staff = staffRepository.findByUserIdAndDeletedAtIsNull(principal.getUserId())
                .filter(s -> s.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new UnauthorizedAccessException("Staff profile required to download payslip"));
        PayrollItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Payslip not found"));
        if (!item.getStaffId().equals(staff.getId())) {
            throw new UnauthorizedAccessException("Cannot download another employee's payslip");
        }
        PayrollRun run = runRepository.findById(item.getPayrollRunId()).orElse(null);
        SalaryStructure structure = salaryRepository.findByStaffId(staff.getId()).orElse(null);
        School school = schoolService.getSchoolProfile(principal.getSchoolId());
        String fullName = staff.getUserId() != null
                ? userRepository.findById(staff.getUserId()).map(User::getFullName).orElse(principal.getFullName())
                : principal.getFullName();

        String period = run != null && run.getPayMonth() >= 1 && run.getPayMonth() <= 12
                ? Month.of(run.getPayMonth()).name() + " " + run.getPayYear()
                : "Payroll Period";

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();
            Font heading = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17, new Color(16, 39, 68));
            Font sub = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new Color(30, 94, 255));
            Font bold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(16, 39, 68));
            Font body = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.BLACK);

            doc.add(new Paragraph(school.getName(), heading));
            doc.add(new Paragraph("OFFICIAL EMPLOYEE PAYSLIP — " + period, sub));
            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("Payslip No: " + item.getPayslipNumber() + "   |   Status: " + item.getStatus(), bold));
            doc.add(new Paragraph("Employee: " + fullName + " (" + staff.getEmployeeCode() + ")   |   Designation: "
                    + (staff.getDesignation() != null ? staff.getDesignation() : "Educator"), body));
            if (structure != null && structure.getBankAccountMasked() != null) {
                doc.add(new Paragraph("Bank Account: " + structure.getBankAccountMasked()
                        + "   |   Working Days: " + item.getPresentDays() + " / " + item.getWorkingDays(), body));
            }
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.addCell(new Paragraph("Component", bold));
            table.addCell(new Paragraph("Amount", bold));
            if (structure != null) {
                table.addCell(new Paragraph("Basic Salary", body));
                table.addCell(new Paragraph(String.valueOf(structure.getBasicSalary()), body));
                table.addCell(new Paragraph("HRA Allowance", body));
                table.addCell(new Paragraph(String.valueOf(structure.getHraAllowance()), body));
                table.addCell(new Paragraph("Transport Allowance", body));
                table.addCell(new Paragraph(String.valueOf(structure.getTransportAllowance()), body));
                table.addCell(new Paragraph("Other Allowances", body));
                table.addCell(new Paragraph(String.valueOf(structure.getOtherAllowances()), body));
                table.addCell(new Paragraph("Gross Earnings", bold));
                table.addCell(new Paragraph(String.valueOf(item.getGrossSalary()), bold));
                table.addCell(new Paragraph("PF Deduction", body));
                table.addCell(new Paragraph("-" + structure.getPfDeduction(), body));
                table.addCell(new Paragraph("Tax / TDS Deduction", body));
                table.addCell(new Paragraph("-" + structure.getTaxDeduction(), body));
                table.addCell(new Paragraph("Other Deductions", body));
                table.addCell(new Paragraph("-" + structure.getOtherDeductions(), body));
            } else {
                table.addCell(new Paragraph("Gross Salary", bold));
                table.addCell(new Paragraph(String.valueOf(item.getGrossSalary()), body));
                table.addCell(new Paragraph("Total Allowances", body));
                table.addCell(new Paragraph(String.valueOf(item.getTotalAllowances()), body));
            }
            table.addCell(new Paragraph("Total Deductions", bold));
            table.addCell(new Paragraph("-" + item.getTotalDeductions(), bold));
            table.addCell(new Paragraph("NET PAYABLE SALARY", sub));
            table.addCell(new Paragraph(String.valueOf(item.getNetSalary()), sub));
            doc.add(table);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("System-generated payslip from School ERP Payroll Office. Confidential.", body));
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate payslip PDF", e);
        }
    }

    private BigDecimal nz(BigDecimal val) {
        return val == null ? BigDecimal.ZERO : val;
    }

    public record PayslipViewDto(
            UUID id,
            String payslipNumber,
            int payMonth,
            int payYear,
            String periodLabel,
            BigDecimal grossSalary,
            BigDecimal totalAllowances,
            BigDecimal totalDeductions,
            BigDecimal netSalary,
            int workingDays,
            int presentDays,
            String status,
            Instant processedAt
    ) {}

    public record MySalarySummaryDto(
            UUID staffId,
            String employeeCode,
            String employeeName,
            String designation,
            SalaryStructure structure,
            BigDecimal latestNetSalary,
            BigDecimal totalCreditedNet,
            List<PayslipViewDto> payslips
    ) {}

    public record SalaryStructureDto(
            @NotNull UUID staffId,
            @NotNull @PositiveOrZero BigDecimal basicSalary,
            BigDecimal hraAllowance,
            BigDecimal transportAllowance,
            BigDecimal otherAllowances,
            BigDecimal pfDeduction,
            BigDecimal taxDeduction,
            BigDecimal otherDeductions,
            String bankAccountMasked,
            LocalDate effectiveFrom
    ) {}

    public record RunPayrollDto(@Min(1) @Max(12) int month, @Min(2020) @Max(2100) int year) {}
    public record PayrollRunDetailDto(PayrollRun run, List<PayrollItem> items) {}
}
