package com.school.erp.auth;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ApiResponse<AuthService.AuthResponseDto> login(
            @Valid @RequestBody AuthService.LoginRequestDto dto,
            HttpServletRequest request) {
        return ApiResponse.ok("Signed in successfully",
                authService.login(dto, extractClientIp(request), request.getHeader("User-Agent")));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthService.AuthResponseDto> refresh(
            @Valid @RequestBody AuthService.RefreshRequestDto dto,
            HttpServletRequest request) {
        return ApiResponse.ok("Token refreshed",
                authService.refresh(dto.refreshToken(), extractClientIp(request), request.getHeader("User-Agent")));
    }

    @PostMapping("/logout")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> logout(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) AuthService.RefreshRequestDto dto,
            HttpServletRequest request) {
        authService.logout(
                principal.getUserId(),
                dto == null ? null : dto.refreshToken(),
                extractClientIp(request));
        return ApiResponse.ok("Signed out", null);
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<AuthService.AuthUserDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(AuthService.AuthUserDto.from(principal));
    }

    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AuthService.ChangePasswordDto dto) {
        authService.changePassword(principal.getUserId(), dto);
        return ApiResponse.ok("Password updated", null);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
