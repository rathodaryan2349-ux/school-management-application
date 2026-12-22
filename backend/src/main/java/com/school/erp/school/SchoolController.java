package com.school.erp.school;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.AppConstants;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class SchoolController {

    private final SchoolService schoolService;

    public SchoolController(SchoolService schoolService) {
        this.schoolService = schoolService;
    }

    @GetMapping("/public/school-profile")
    public ApiResponse<School> getPublicProfile() {
        return ApiResponse.ok(schoolService.getSchoolProfile(AppConstants.DEFAULT_SCHOOL_ID));
    }

    @PutMapping("/school/profile")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<School> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SchoolService.SchoolUpdateDto dto) {
        return ApiResponse.ok("School profile updated", schoolService.updateSchoolProfile(principal.getSchoolId(), dto));
    }

    @GetMapping("/branches")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Branch>> listBranches(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(schoolService.listBranches(principal.getSchoolId()));
    }

    @PostMapping("/branches")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Branch> createBranch(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SchoolService.BranchRequestDto dto) {
        return ApiResponse.ok("Branch created", schoolService.createBranch(principal.getSchoolId(), dto));
    }

    @GetMapping("/sessions")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<AcademicSession>> listSessions(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(schoolService.listSessions(principal.getSchoolId()));
    }

    @PostMapping("/sessions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<AcademicSession> createSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SchoolService.SessionRequestDto dto) {
        return ApiResponse.ok("Academic session created", schoolService.createSession(principal.getSchoolId(), dto));
    }

    @PatchMapping("/sessions/{id}/activate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<AcademicSession> activateSession(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ApiResponse.ok("Academic session activated", schoolService.activateSession(principal.getSchoolId(), id));
    }

    @GetMapping("/settings")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<SchoolSetting>> listSettings(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(schoolService.listSettings(principal.getSchoolId()));
    }

    @PutMapping("/settings")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<SchoolSetting> upsertSetting(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SchoolService.SettingRequestDto dto) {
        return ApiResponse.ok("Setting saved", schoolService.upsertSetting(principal.getSchoolId(), dto));
    }
}
