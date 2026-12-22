package com.school.erp.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    Page<AuditLog> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId, Pageable pageable);
    Page<AuditLog> findBySchoolIdAndActionContainingIgnoreCaseOrderByCreatedAtDesc(UUID schoolId, String action, Pageable pageable);
}
