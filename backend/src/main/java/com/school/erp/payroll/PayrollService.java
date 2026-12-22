package com.school.erp.payroll;

import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.security.UserPrincipal;
import com.school.erp.staff.Staff;
import com.school.erp.staff.StaffRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class PayrollService {

    private final SalaryStructureRepository salaryRepository;
    private final PayrollRunRepository runRepository;
    private final PayrollItemRepository itemRepository;
    private final StaffRepository staffRepository;

    public PayrollService(SalaryStructureRepository salaryRepository,
                          PayrollRunRepository runRepository,
                          PayrollItemRepository itemRepository,
                          StaffRepository staffRepository) {
        this.salaryRepository = salaryRepository;
        this.runRepository = runRepository;
        this.itemRepository = itemRepository;
        this.staffRepository = staffRepository;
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

    private BigDecimal nz(BigDecimal val) {
        return val == null ? BigDecimal.ZERO : val;
    }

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
