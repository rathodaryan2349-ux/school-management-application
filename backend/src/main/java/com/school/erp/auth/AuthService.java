package com.school.erp.auth;

import com.school.erp.audit.AuditService;
import com.school.erp.common.AppConstants;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.security.JwtTokenProvider;
import com.school.erp.security.UserPrincipal;
import com.school.erp.user.LoginSession;
import com.school.erp.user.LoginSessionRepository;
import com.school.erp.user.User;
import com.school.erp.user.UserRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    private final UserRepository userRepository;
    private final LoginSessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuditService auditService;
    private final long refreshExpirationMs;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(UserRepository userRepository,
                       LoginSessionRepository sessionRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       AuditService auditService,
                       @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.auditService = auditService;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @Transactional
    public AuthResponseDto login(LoginRequestDto request, String ipAddress, String userAgent) {
        User user = userRepository.findActiveByLogin(AppConstants.DEFAULT_SCHOOL_ID, request.login().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        if (!user.isActive()) {
            throw new UnauthorizedAccessException("User account is deactivated");
        }
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new LockedException("Account is temporarily locked due to repeated failed attempts");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(LOCK_DURATION));
            }
            userRepository.save(user);
            auditService.log(user.getSchoolId(), user.getId(), user.getUsername(),
                    "LOGIN_FAILED", "USER", user.getId().toString(), "Invalid password", ipAddress);
            throw new BadCredentialsException("Invalid credentials");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        UserPrincipal principal = new UserPrincipal(user);
        String accessToken = jwtTokenProvider.createAccessToken(principal);
        String refreshToken = issueRefreshToken(user.getId(), ipAddress, userAgent);

        auditService.log(user.getSchoolId(), user.getId(), user.getUsername(),
                "LOGIN_SUCCESS", "USER", user.getId().toString(), "Authenticated via password", ipAddress);

        return new AuthResponseDto(accessToken, refreshToken, "Bearer", AuthUserDto.from(principal));
    }

    @Transactional
    public AuthResponseDto refresh(String rawRefreshToken, String ipAddress, String userAgent) {
        String tokenHash = sha256(rawRefreshToken);
        LoginSession session = sessionRepository.findByRefreshTokenHashAndRevokedAtIsNull(tokenHash)
                .orElseThrow(() -> new UnauthorizedAccessException("Invalid or revoked refresh token"));

        if (session.getExpiresAt().isBefore(Instant.now())) {
            session.setRevokedAt(Instant.now());
            sessionRepository.save(session);
            throw new UnauthorizedAccessException("Refresh session expired");
        }

        User user = userRepository.findById(session.getUserId())
                .filter(u -> u.isActive() && u.getDeletedAt() == null)
                .orElseThrow(() -> new UnauthorizedAccessException("Account unavailable"));

        session.setRevokedAt(Instant.now());
        sessionRepository.save(session);

        UserPrincipal principal = new UserPrincipal(user);
        String newAccess = jwtTokenProvider.createAccessToken(principal);
        String newRefresh = issueRefreshToken(user.getId(), ipAddress, userAgent);
        return new AuthResponseDto(newAccess, newRefresh, "Bearer", AuthUserDto.from(principal));
    }

    @Transactional
    public void logout(UUID userId, String rawRefreshToken, String ipAddress) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            sessionRepository.findByRefreshTokenHashAndRevokedAtIsNull(sha256(rawRefreshToken))
                    .ifPresent(s -> {
                        s.setRevokedAt(Instant.now());
                        sessionRepository.save(s);
                    });
        } else {
            List<LoginSession> active = sessionRepository.findByUserIdAndRevokedAtIsNull(userId);
            Instant now = Instant.now();
            active.forEach(s -> s.setRevokedAt(now));
            sessionRepository.saveAll(active);
        }
        auditService.log(AppConstants.DEFAULT_SCHOOL_ID, userId, null,
                "LOGOUT", "USER", userId.toString(), "Session revoked", ipAddress);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordDto dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedAccessException("User not found"));
        if (!passwordEncoder.matches(dto.currentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(dto.newPassword()));
        userRepository.save(user);

        List<LoginSession> active = sessionRepository.findByUserIdAndRevokedAtIsNull(userId);
        Instant now = Instant.now();
        active.forEach(s -> s.setRevokedAt(now));
        sessionRepository.saveAll(active);
    }

    private String issueRefreshToken(UUID userId, String ipAddress, String userAgent) {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        LoginSession session = new LoginSession();
        session.setUserId(userId);
        session.setRefreshTokenHash(sha256(rawToken));
        session.setIpAddress(ipAddress);
        session.setUserAgent(userAgent != null && userAgent.length() > 490 ? userAgent.substring(0, 490) : userAgent);
        session.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        sessionRepository.save(session);
        return rawToken;
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public record LoginRequestDto(@NotBlank String login, @NotBlank String password) {}

    public record RefreshRequestDto(@NotBlank String refreshToken) {}

    public record ChangePasswordDto(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {}

    public record AuthUserDto(
            UUID id,
            UUID schoolId,
            UUID branchId,
            String username,
            String email,
            String fullName,
            List<String> roles,
            List<String> permissions
    ) {
        public static AuthUserDto from(UserPrincipal p) {
            return new AuthUserDto(
                    p.getUserId(),
                    p.getSchoolId(),
                    p.getBranchId(),
                    p.getUsername(),
                    p.getEmail(),
                    p.getFullName(),
                    List.copyOf(p.getRoleCodes()),
                    p.getAuthorities().stream()
                            .map(a -> a.getAuthority())
                            .filter(a -> !a.startsWith("ROLE_"))
                            .sorted()
                            .toList()
            );
        }
    }

    public record AuthResponseDto(
            String accessToken,
            String refreshToken,
            String tokenType,
            AuthUserDto user
    ) {}
}
