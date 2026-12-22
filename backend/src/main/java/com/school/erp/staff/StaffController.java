package com.school.erp.staff;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.AppConstants;
import com.school.erp.common.PagedResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping("/public/faculty")
    public ApiResponse<List<StaffService.StaffProfileDto>> publicFaculty() {
        return ApiResponse.ok(staffService.listPublicFaculty(AppConstants.DEFAULT_SCHOOL_ID));
    }

    @GetMapping("/staff")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','HR_MANAGER','ACCOUNTANT')")
    public ApiResponse<PagedResponse<StaffService.StaffProfileDto>> listStaff(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(staffService.listStaff(principal.getSchoolId(), page, size));
    }

    @GetMapping("/teachers")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<StaffService.StaffProfileDto>> listTeachers(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(staffService.listTeachers(principal.getSchoolId()));
    }

    @PostMapping("/staff")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','HR_MANAGER')")
    public ApiResponse<StaffService.StaffProfileDto> createStaff(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StaffService.CreateStaffDto dto) {
        return ApiResponse.ok("Staff member created",
                staffService.createStaff(principal.getSchoolId(), principal.getBranchId(), dto));
    }

    @PutMapping("/staff/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','HR_MANAGER')")
    public ApiResponse<StaffService.StaffProfileDto> updateStaff(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody StaffService.UpdateStaffDto dto) {
        return ApiResponse.ok("Staff profile updated", staffService.updateStaff(principal.getSchoolId(), id, dto));
    }

    @DeleteMapping("/staff/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','HR_MANAGER')")
    public ApiResponse<Void> deleteStaff(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        staffService.softDeleteStaff(principal.getSchoolId(), id);
        return ApiResponse.ok("Staff record archived", null);
    }

    @PostMapping("/staff/attendance")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','HR_MANAGER')")
    public ApiResponse<StaffAttendance> markAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StaffService.MarkStaffAttendanceDto dto) {
        return ApiResponse.ok("Staff attendance marked",
                staffService.markStaffAttendance(principal.getSchoolId(), principal.getUserId(), dto));
    }

    @GetMapping("/staff/attendance")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','HR_MANAGER')")
    public ApiResponse<List<StaffAttendance>> getAttendance(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ApiResponse.ok(staffService.getStaffAttendanceByDate(
                principal.getSchoolId(), date != null ? date : LocalDate.now()));
    }

    @PostMapping("/leaves")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<LeaveRequest> submitLeave(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StaffService.SubmitLeaveDto dto) {
        return ApiResponse.ok("Leave request submitted",
                staffService.submitLeaveRequest(principal.getSchoolId(), principal.getUserId(), dto));
    }

    @GetMapping("/leaves")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<LeaveRequest>> listLeaves(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "false") boolean all) {
        boolean canSeeAll = all && (principal.hasRole("SUPER_ADMIN") || principal.hasRole("SCHOOL_ADMIN")
                || principal.hasRole("PRINCIPAL") || principal.hasRole("HR_MANAGER"));
        return ApiResponse.ok(staffService.listLeaveRequests(principal.getSchoolId(), principal.getUserId(), canSeeAll));
    }

    @PatchMapping("/leaves/{id}/review")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','HR_MANAGER')")
    public ApiResponse<LeaveRequest> reviewLeave(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody StaffService.ReviewLeaveDto dto) {
        return ApiResponse.ok("Leave request reviewed",
                staffService.reviewLeaveRequest(principal.getSchoolId(), id, principal.getUserId(), dto));
    }
}
