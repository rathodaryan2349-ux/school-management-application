package com.school.erp.payroll;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payroll")
public class PayrollController {

    private final PayrollService payrollService;

    public PayrollController(PayrollService payrollService) {
        this.payrollService = payrollService;
    }

    @GetMapping("/salary-structures")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','HR_MANAGER')")
    public ApiResponse<List<SalaryStructure>> listStructures(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(payrollService.listSalaryStructures(principal.getSchoolId()));
    }

    @PutMapping("/salary-structures")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT','HR_MANAGER')")
    public ApiResponse<SalaryStructure> upsertStructure(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PayrollService.SalaryStructureDto dto) {
        return ApiResponse.ok("Salary structure saved", payrollService.upsertSalaryStructure(principal.getSchoolId(), dto));
    }

    @GetMapping("/runs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','HR_MANAGER')")
    public ApiResponse<List<PayrollRun>> listRuns(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(payrollService.listRuns(principal.getSchoolId()));
    }

    @PostMapping("/runs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT','HR_MANAGER')")
    public ApiResponse<PayrollService.PayrollRunDetailDto> runPayroll(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PayrollService.RunPayrollDto dto) {
        return ApiResponse.ok("Payroll processed", payrollService.runMonthlyPayroll(principal, dto.month(), dto.year()));
    }

    @GetMapping("/runs/{runId}/items")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','HR_MANAGER')")
    public ApiResponse<List<PayrollItem>> listRunItems(@PathVariable UUID runId) {
        return ApiResponse.ok(payrollService.listRunItems(runId));
    }

    @GetMapping("/my-payslips")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<PayrollItem>> myPayslips(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(payrollService.myPayslips(principal));
    }

    @GetMapping("/my-payslips/summary")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<PayrollService.MySalarySummaryDto> mySalarySummary(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(payrollService.mySalarySummary(principal));
    }

    @GetMapping("/my-payslips/{itemId}/pdf")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<byte[]> downloadMyPayslipPdf(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID itemId) {
        byte[] pdf = payrollService.generateMyPayslipPdf(principal, itemId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"payslip-" + itemId + ".pdf\"")
                .body(pdf);
    }
}
