package com.school.erp.audit;

import com.school.erp.common.PagedResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(UUID schoolId, UUID userId, String username, String action,
                    String entityType, String entityId, String details, String ipAddress) {
        AuditLog entry = new AuditLog();
        entry.setSchoolId(schoolId);
        entry.setUserId(userId);
        entry.setUsername(username);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetails(details);
        entry.setIpAddress(ipAddress);
        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLog> getLogs(UUID schoolId, String actionFilter, Pageable pageable) {
        if (actionFilter != null && !actionFilter.isBlank()) {
            return PagedResponse.from(
                    auditLogRepository.findBySchoolIdAndActionContainingIgnoreCaseOrderByCreatedAtDesc(
                            schoolId, actionFilter.trim(), pageable));
        }
        return PagedResponse.from(auditLogRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId, pageable));
    }
}
