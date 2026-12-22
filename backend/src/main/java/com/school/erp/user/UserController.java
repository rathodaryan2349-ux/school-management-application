package com.school.erp.user;

import com.school.erp.common.ApiResponse;
import com.school.erp.common.PagedResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','HR_MANAGER','LIBRARIAN')")
    public ApiResponse<PagedResponse<UserService.UserSummaryDto>> listUsers(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(userService.listUsers(principal.getSchoolId(), search, page, size));
    }

    @GetMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','HR_MANAGER')")
    public ApiResponse<UserService.UserSummaryDto> getUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        return ApiResponse.ok(userService.getUser(principal.getSchoolId(), id));
    }

    @PostMapping("/users")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<UserService.UserSummaryDto> createUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserService.CreateUserDto dto) {
        return ApiResponse.ok("User created", userService.createUser(principal.getSchoolId(), dto));
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<UserService.UserSummaryDto> updateUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody UserService.UpdateUserDto dto) {
        return ApiResponse.ok("User updated", userService.updateUserRolesAndStatus(principal.getSchoolId(), id, dto));
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<Void> deleteUser(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {
        userService.softDeleteUser(principal.getSchoolId(), id);
        return ApiResponse.ok("User deactivated", null);
    }

    @GetMapping("/roles")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL')")
    public ApiResponse<List<UserService.RoleDto>> listRoles(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(userService.listRoles(principal.getSchoolId()));
    }

    @PostMapping("/roles")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<UserService.RoleDto> createRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UserService.CreateRoleDto dto) {
        return ApiResponse.ok("Role created", userService.createCustomRole(principal.getSchoolId(), dto));
    }

    @PutMapping("/roles/{id}/permissions")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<UserService.RoleDto> updateRolePermissions(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody Set<UUID> permissionIds) {
        return ApiResponse.ok("Role permissions updated",
                userService.updateRolePermissions(principal.getSchoolId(), id, permissionIds));
    }

    @GetMapping("/permissions")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN')")
    public ApiResponse<List<Permission>> listPermissions() {
        return ApiResponse.ok(userService.listPermissions());
    }
}
