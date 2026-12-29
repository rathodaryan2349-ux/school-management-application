package com.school.erp.teacherportal;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/teacher-portal")
public class TeacherPortalController {

    private final TeacherPortalService portalService;

    public TeacherPortalController(TeacherPortalService portalService) {
        this.portalService = portalService;
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.TeacherDashboardDto> dashboard(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getDashboard(principal));
    }

    @GetMapping("/profile")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.TeacherProfileResponseDto> profile(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.getProfile(principal));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.TeacherProfileResponseDto> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TeacherPortalService.UpdateTeacherProfileDto dto) {
        return ApiResponse.ok("Profile updated", portalService.updatePermittedProfile(principal, dto));
    }

    @PostMapping("/profile/photo")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.TeacherProfileResponseDto> uploadPhoto(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Teacher photograph uploaded", portalService.uploadPhoto(principal, file));
    }

    @GetMapping("/photo/{staffId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> viewPhoto(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID staffId) {
        TeacherPortalService.PhotoDownload photo = portalService.loadPhoto(principal, staffId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=300")
                .body(photo.resource());
    }

    @GetMapping("/classes")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.TeacherClassAssignmentDto>> assignedClasses(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAssignedClasses(principal));
    }

    @GetMapping("/students")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.TeacherStudentSummaryDto>> assignedStudents(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) String search) {
        return ApiResponse.ok(portalService.listAssignedStudents(principal, classId, search));
    }

    @GetMapping("/students/{studentId}/overview")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.TeacherStudentOverviewDto> studentOverview(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID studentId) {
        return ApiResponse.ok(portalService.getStudentOverview(principal, studentId));
    }

    @GetMapping("/homework")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.TeacherHomeworkViewDto>> teacherHomework(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) String status) {
        return ApiResponse.ok(portalService.listTeacherHomework(principal, classId, status));
    }

    @GetMapping("/evaluations")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.TeacherEvaluationItemDto>> evaluationQueue(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID homeworkId,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) String status) {
        return ApiResponse.ok(portalService.listEvaluationQueue(principal, homeworkId, classId, status));
    }

    @GetMapping("/examinations")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.TeacherExaminationViewDto>> examinations(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAuthorizedExaminations(principal));
    }

    @GetMapping("/examinations/{examinationId}/marks-sheet")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.MarksSheetResponseDto> marksSheet(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID examinationId,
            @RequestParam UUID classId,
            @RequestParam UUID subjectId) {
        return ApiResponse.ok(portalService.getMarksSheet(principal, examinationId, classId, subjectId));
    }

    @GetMapping("/analytics")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<TeacherPortalService.ClassPerformanceDto> analytics(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID examinationId) {
        return ApiResponse.ok(portalService.getClassPerformanceAnalytics(principal, classId, examinationId));
    }

    @GetMapping("/analytics/export.csv")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<byte[]> exportAnalyticsCsv(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID examinationId) {
        byte[] csv = portalService.exportPerformanceCsv(principal, classId, examinationId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"class-performance.csv\"")
                .body(csv);
    }

    @GetMapping("/analytics/export.pdf")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<byte[]> exportAnalyticsPdf(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID examinationId) {
        byte[] pdf = portalService.exportPerformancePdf(principal, classId, examinationId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"class-performance.pdf\"")
                .body(pdf);
    }

    @GetMapping("/lesson-plans")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.LessonPlanViewDto>> listLessonPlans(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID subjectId,
            @RequestParam(required = false) String scope,
            @RequestParam(required = false) String status) {
        return ApiResponse.ok(portalService.listLessonPlans(principal, classId, subjectId, scope, status));
    }

    @PostMapping("/lesson-plans")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<LessonPlan> createLessonPlan(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TeacherPortalService.LessonPlanDto dto) {
        return ApiResponse.ok("Lesson plan saved", portalService.createLessonPlan(principal, dto));
    }

    @PutMapping("/lesson-plans/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<LessonPlan> updateLessonPlan(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody TeacherPortalService.LessonPlanDto dto) {
        return ApiResponse.ok("Lesson plan updated", portalService.updateLessonPlan(principal, id, dto));
    }

    @DeleteMapping("/lesson-plans/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<Void> deleteLessonPlan(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        portalService.deleteLessonPlan(principal, id);
        return ApiResponse.ok("Lesson plan deleted", null);
    }

    @GetMapping("/recipients")
    @PreAuthorize("hasRole('TEACHER')")
    public ApiResponse<List<TeacherPortalService.RecipientOptionDto>> recipients(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(portalService.listAuthorizedRecipients(principal));
    }
}
