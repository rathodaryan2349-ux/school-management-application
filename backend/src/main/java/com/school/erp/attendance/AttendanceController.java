package com.school.erp.attendance;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @PostMapping("/students/bulk")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<List<AttendanceRecord>> markClassAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AttendanceService.BulkAttendanceDto dto) {
        return ApiResponse.ok("Attendance saved", attendanceService.markClassAttendance(principal, dto));
    }

    @GetMapping("/class/{classId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<List<AttendanceRecord>> getClassAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID classId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ApiResponse.ok(attendanceService.getClassAttendance(
                principal, classId, date != null ? date : LocalDate.now()));
    }

    @GetMapping("/class/{classId}/monthly")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<AttendanceService.MonthlyClassAttendanceSummary> getMonthlyClassAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID classId,
            @RequestParam int month,
            @RequestParam int year) {
        return ApiResponse.ok(attendanceService.getMonthlyClassSummary(principal, classId, month, year));
    }

    @GetMapping("/class/{classId}/monthly/report")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ResponseEntity<byte[]> exportMonthlyClassAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID classId,
            @RequestParam int month,
            @RequestParam int year) {
        byte[] csv = attendanceService.exportMonthlyClassReportCsv(principal, classId, month, year);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"class-attendance-" + year + "-" + month + ".csv\"")
                .body(csv);
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<AttendanceService.StudentAttendanceSummary> getStudentAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID studentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ApiResponse.ok(attendanceService.getStudentAttendance(principal, studentId, from, to));
    }

    @GetMapping("/student/{studentId}/report")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<byte[]> exportStudentAttendanceReport(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID studentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        byte[] csv = attendanceService.exportStudentAttendanceCsv(principal, studentId, from, to);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"attendance-report-" + studentId + ".csv\"")
                .body(csv);
    }

    @GetMapping("/low-alerts")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<List<AttendanceService.LowAttendanceAlert>> getLowAttendanceAlerts(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "75.0") double threshold) {
        return ApiResponse.ok(attendanceService.getLowAttendanceAlerts(principal.getSchoolId(), threshold));
    }
}
