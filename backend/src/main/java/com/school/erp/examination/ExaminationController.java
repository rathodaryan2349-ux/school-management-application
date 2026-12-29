package com.school.erp.examination;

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
@RequestMapping("/api/v1")
public class ExaminationController {

    private final ExaminationService examinationService;

    public ExaminationController(ExaminationService examinationService) {
        this.examinationService = examinationService;
    }

    @GetMapping("/examinations")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Examination>> listExaminations(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "false") boolean publishedOnly) {
        boolean forcePublished = publishedOnly || principal.hasRole("STUDENT") || principal.hasRole("PARENT");
        return ApiResponse.ok(examinationService.listExaminations(principal.getSchoolId(), forcePublished));
    }

    @GetMapping("/examinations/upcoming")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Examination>> listUpcomingExaminations(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(examinationService.listUpcomingExaminations(principal.getSchoolId()));
    }

    @PostMapping("/examinations")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Examination> createExamination(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ExaminationService.CreateExamDto dto) {
        return ApiResponse.ok("Examination created", examinationService.createExamination(principal.getSchoolId(), dto));
    }

    @PatchMapping("/examinations/{id}/publish")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Examination> togglePublish(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam boolean published) {
        return ApiResponse.ok("Publication status updated",
                examinationService.togglePublish(principal.getSchoolId(), id, published));
    }

    @GetMapping("/examinations/{id}/schedules")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<ExamSchedule>> listSchedules(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam(required = false) UUID classId) {
        return ApiResponse.ok(examinationService.listSchedules(principal, id, classId));
    }

    @PostMapping("/examinations/{id}/schedules")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<ExamSchedule> addSchedule(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody ExaminationService.ExamScheduleDto dto) {
        return ApiResponse.ok("Exam schedule added", examinationService.addSchedule(principal.getSchoolId(), id, dto));
    }

    @GetMapping("/examinations/{id}/marks")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<List<ExamMark>> listMarks(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ApiResponse.ok(examinationService.listExamMarksForPrincipal(principal, id));
    }

    @PostMapping("/examinations/{id}/marks")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<List<ExamMark>> saveMarks(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody List<ExaminationService.MarkEntryDto> entries) {
        return ApiResponse.ok("Marks saved", examinationService.saveMarks(principal, id, entries));
    }

    @GetMapping("/results/report-card")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<ExaminationService.ReportCardDto> getReportCard(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam UUID examinationId,
            @RequestParam UUID studentId) {
        return ApiResponse.ok(examinationService.getStudentReportCard(principal, examinationId, studentId));
    }

    @GetMapping("/results/report-card/pdf")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<byte[]> downloadReportCardPdf(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam UUID examinationId,
            @RequestParam UUID studentId) {
        byte[] pdf = examinationService.generateReportCardPdf(principal, examinationId, studentId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"report-card-" + examinationId + ".pdf\"")
                .body(pdf);
    }

    @GetMapping("/examinations/grade-scales")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<GradeScale>> listGradeScales(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(examinationService.listGradeScales(principal.getSchoolId()));
    }
}
