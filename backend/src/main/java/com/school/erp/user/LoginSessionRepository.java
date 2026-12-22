package com.school.erp.user;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LoginSessionRepository extends JpaRepository<LoginSession, UUID> {
    Optional<LoginSession> findByRefreshTokenHashAndRevokedAtIsNull(String refreshTokenHash);
    List<LoginSession> findByUserIdAndRevokedAtIsNull(UUID userId);
}
