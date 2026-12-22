package com.school.erp.student;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.PagedResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping("/students")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','TEACHER','ACCOUNTANT','RECEPTIONIST','LIBRARIAN','TRANSPORT_MANAGER')")
    public ApiResponse<PagedResponse<Student>> listStudents(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(studentService.listStudents(principal.getSchoolId(), classId, status, search, page, size));
    }

    @GetMapping("/students/my")
    @PreAuthorize("hasAnyRole('STUDENT','PARENT')")
    public ApiResponse<List<Student>> myStudents(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(studentService.myChildrenOrSelf(principal));
    }

    @GetMapping("/students/{id}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<StudentService.StudentDetailDto> getStudent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ApiResponse.ok(studentService.getStudentDetail(principal, id));
    }

    @PostMapping("/students")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','RECEPTIONIST')")
    public ApiResponse<Student> registerStudent(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StudentService.RegisterStudentDto dto) {
        return ApiResponse.ok("Student registered",
                studentService.registerStudent(principal.getSchoolId(), principal.getBranchId(), dto));
    }

    @PutMapping("/students/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Student> updateStudent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody StudentService.UpdateStudentDto dto) {
        return ApiResponse.ok("Student updated", studentService.updateStudent(principal.getSchoolId(), id, dto));
    }

    @PostMapping("/students/{id}/guardians")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Guardian> linkGuardian(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody StudentService.LinkGuardianDto dto) {
        return ApiResponse.ok("Guardian linked",
                studentService.linkGuardian(principal.getSchoolId(), principal.getBranchId(), id, dto));
    }

    @PostMapping("/students/{id}/promote")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<Student> promoteStudent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody StudentService.PromoteStudentDto dto) {
        return ApiResponse.ok("Student promoted", studentService.promoteStudent(principal.getSchoolId(), id, dto));
    }

    @PostMapping("/students/{id}/documents")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','RECEPTIONIST')")
    public ApiResponse<StudentDocument> uploadDocument(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestParam String documentType,
            @RequestParam String title,
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Document uploaded",
                studentService.uploadDocument(principal.getSchoolId(), id, principal.getUserId(), documentType, title, file));
    }

    @DeleteMapping("/students/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Void> deleteStudent(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        studentService.softDeleteStudent(principal.getSchoolId(), id);
        return ApiResponse.ok("Student withdrawn", null);
    }

    @GetMapping("/guardians")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','RECEPTIONIST')")
    public ApiResponse<List<Guardian>> listGuardians(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(studentService.listGuardians(principal.getSchoolId()));
    }
}
