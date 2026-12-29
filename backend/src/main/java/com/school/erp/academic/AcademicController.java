package com.school.erp.academic;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.AppConstants;
import com.school.erp.security.SecurityGuard;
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
@RequestMapping("/api/v1")
public class AcademicController {

    private final AcademicService academicService;
    private final SecurityGuard securityGuard;

    public AcademicController(AcademicService academicService, SecurityGuard securityGuard) {
        this.academicService = academicService;
        this.securityGuard = securityGuard;
    }

    @GetMapping("/public/academics/classes")
    public ApiResponse<List<SchoolClass>> publicClasses() {
        return ApiResponse.ok(academicService.listClasses(AppConstants.DEFAULT_SCHOOL_ID));
    }

    @GetMapping("/public/academics/subjects")
    public ApiResponse<List<Subject>> publicSubjects() {
        return ApiResponse.ok(academicService.listSubjects(AppConstants.DEFAULT_SCHOOL_ID));
    }

    @GetMapping("/departments")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Department>> listDepartments(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(academicService.listDepartments(principal.getSchoolId()));
    }

    @PostMapping("/departments")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Department> createDepartment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.DepartmentDto dto) {
        return ApiResponse.ok("Department created", academicService.createDepartment(principal.getSchoolId(), dto));
    }

    @GetMapping("/academics/classes")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<SchoolClass>> listClasses(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(academicService.listClasses(principal.getSchoolId()));
    }

    @GetMapping("/academics/my-classes")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<SchoolClass>> listMyAccessibleClasses(@AuthenticationPrincipal UserPrincipal principal) {
        List<SchoolClass> all = academicService.listClasses(principal.getSchoolId());
        if (securityGuard.isAdminOrExecutive(principal)) {
            return ApiResponse.ok(all);
        }
        return ApiResponse.ok(all.stream().filter(c -> securityGuard.canAccessClass(principal, c.getId())).toList());
    }

    @PostMapping("/academics/classes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<SchoolClass> createClass(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.ClassDto dto) {
        return ApiResponse.ok("Class created", academicService.createClass(principal.getSchoolId(), principal.getBranchId(), dto));
    }

    @GetMapping("/academics/sections")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Section>> listSections(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId) {
        return ApiResponse.ok(academicService.listSections(principal.getSchoolId(), classId));
    }

    @PostMapping("/academics/sections")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Section> createSection(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.SectionDto dto) {
        return ApiResponse.ok("Section created", academicService.createSection(principal.getSchoolId(), dto));
    }

    @GetMapping("/academics/subjects")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Subject>> listSubjects(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(academicService.listSubjects(principal.getSchoolId()));
    }

    @PostMapping("/academics/subjects")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Subject> createSubject(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.SubjectDto dto) {
        return ApiResponse.ok("Subject created", academicService.createSubject(principal.getSchoolId(), dto));
    }

    @GetMapping("/academics/class-subjects")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<ClassSubject>> listClassSubjects(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID teacherId) {
        return ApiResponse.ok(academicService.listClassSubjects(principal.getSchoolId(), classId, teacherId));
    }

    @PostMapping("/academics/class-subjects")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<ClassSubject> assignSubject(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.ClassSubjectDto dto) {
        return ApiResponse.ok("Subject allocated", academicService.assignSubjectToClass(principal.getSchoolId(), dto));
    }

    @GetMapping("/timetable")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<TimetableSlot>> getTimetable(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID teacherId) {
        return ApiResponse.ok(academicService.getTimetableForPrincipal(principal, classId, teacherId));
    }

    @PostMapping("/timetable")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<TimetableSlot> createTimetableSlot(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.TimetableSlotDto dto) {
        return ApiResponse.ok("Timetable slot saved", academicService.createTimetableSlot(principal.getSchoolId(), dto));
    }

    @GetMapping("/academics/syllabus")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<SyllabusItem>> listSyllabus(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId) {
        return ApiResponse.ok(academicService.listSyllabusForPrincipal(principal, classId));
    }

    @PostMapping("/academics/syllabus")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<SyllabusItem> createSyllabusItem(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.SyllabusDto dto) {
        return ApiResponse.ok("Syllabus item saved", academicService.createSyllabusItem(principal.getSchoolId(), dto));
    }

    @GetMapping("/homework")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Homework>> listHomework(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) UUID teacherId) {
        return ApiResponse.ok(academicService.listHomeworkForPrincipal(principal, classId, teacherId));
    }

    @GetMapping("/homework/my")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<List<AcademicService.StudentHomeworkDto>> listMyHomework(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(academicService.listMyHomework(principal));
    }

    @GetMapping("/homework/{id}/download")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> downloadHomeworkAttachment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        Resource res = academicService.loadHomeworkAttachment(principal, id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + res.getFilename() + "\"")
                .body(res);
    }

    @GetMapping("/homework/submissions/{submissionId}/download")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> downloadSubmissionAttachment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID submissionId) {
        Resource res = academicService.loadSubmissionAttachment(principal, submissionId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + res.getFilename() + "\"")
                .body(res);
    }

    @PostMapping("/homework")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<Homework> createHomework(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AcademicService.HomeworkDto dto) {
        return ApiResponse.ok("Homework saved", academicService.createHomework(principal, dto));
    }

    @PostMapping("/homework/with-attachment")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<Homework> createHomeworkWithAttachment(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam UUID classId,
            @RequestParam(required = false) UUID sectionId,
            @RequestParam UUID subjectId,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam(required = false) java.time.LocalDate assignedDate,
            @RequestParam java.time.LocalDate dueDate,
            @RequestParam(required = false) java.math.BigDecimal maxScore,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) MultipartFile file) {
        AcademicService.HomeworkDto dto = new AcademicService.HomeworkDto(
                classId, sectionId, subjectId, null, title, description, assignedDate, dueDate, maxScore, status);
        return ApiResponse.ok("Homework saved", academicService.createHomeworkWithAttachment(principal, dto, file));
    }

    @PutMapping("/homework/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<Homework> updateHomework(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam UUID classId,
            @RequestParam(required = false) UUID sectionId,
            @RequestParam UUID subjectId,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam(required = false) java.time.LocalDate assignedDate,
            @RequestParam java.time.LocalDate dueDate,
            @RequestParam(required = false) java.math.BigDecimal maxScore,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) MultipartFile file) {
        AcademicService.HomeworkDto dto = new AcademicService.HomeworkDto(
                classId, sectionId, subjectId, null, title, description, assignedDate, dueDate, maxScore, status);
        return ApiResponse.ok("Homework updated", academicService.updateHomework(principal, id, dto, file));
    }

    @PatchMapping("/homework/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<Homework> updateHomeworkStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam String status) {
        return ApiResponse.ok("Homework status updated", academicService.updateHomeworkStatus(principal, id, status));
    }

    @PostMapping("/homework/{id}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<HomeworkSubmission> submitHomework(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam(required = false) String submissionText,
            @RequestParam(required = false) MultipartFile file) {
        return ApiResponse.ok("Assignment submitted", academicService.submitHomework(principal, id, submissionText, file));
    }

    @GetMapping("/homework/{id}/submissions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER')")
    public ApiResponse<List<HomeworkSubmission>> listSubmissions(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ApiResponse.ok(academicService.listSubmissions(principal, id));
    }

    @PatchMapping("/homework/submissions/{submissionId}/grade")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<HomeworkSubmission> gradeSubmission(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID submissionId,
            @Valid @RequestBody AcademicService.GradeSubmissionDto dto) {
        return ApiResponse.ok("Submission graded", academicService.gradeSubmission(principal, submissionId, dto));
    }

    @GetMapping("/academics/materials")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<StudyMaterial>> listMaterials(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId) {
        return ApiResponse.ok(academicService.listStudyMaterialsForPrincipal(principal, classId));
    }

    @GetMapping("/academics/materials/{id}/download")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> downloadMaterial(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        AcademicService.MaterialDownload dl = academicService.loadStudyMaterialDownload(principal, id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(dl.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + dl.filename() + "\"")
                .body(dl.resource());
    }

    @PostMapping("/academics/materials")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<StudyMaterial> uploadMaterial(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam UUID classId,
            @RequestParam UUID subjectId,
            @RequestParam String title,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String resourceType,
            @RequestParam(required = false) String chapterName,
            @RequestParam(required = false) String videoUrl,
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Study material uploaded",
                academicService.uploadStudyMaterial(principal, classId, subjectId, title, description, resourceType, chapterName, videoUrl, file));
    }

    @PutMapping("/academics/materials/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','TEACHER')")
    public ApiResponse<StudyMaterial> updateMaterial(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody AcademicService.StudyMaterialUpdateDto dto) {
        return ApiResponse.ok("Study material updated", academicService.updateStudyMaterial(principal, id, dto));
    }
}
