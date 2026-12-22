package com.school.erp.reports;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/executive-summary")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT','HR_MANAGER','RECEPTIONIST','LIBRARIAN','TRANSPORT_MANAGER')")
    public ApiResponse<ReportService.ExecutiveSummaryDto> executiveSummary(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(reportService.getExecutiveSummary(principal.getSchoolId()));
    }

    @GetMapping("/export/students.csv")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ResponseEntity<byte[]> exportStudents(@AuthenticationPrincipal UserPrincipal principal) {
        byte[] csv = reportService.exportStudentsCsv(principal.getSchoolId()).getBytes();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"students-report.csv\"")
                .body(csv);
    }

    @GetMapping("/export/fees.csv")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT')")
    public ResponseEntity<byte[]> exportFees(@AuthenticationPrincipal UserPrincipal principal) {
        byte[] csv = reportService.exportFeesCsv(principal.getSchoolId()).getBytes();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"fees-report.csv\"")
                .body(csv);
    }
}
