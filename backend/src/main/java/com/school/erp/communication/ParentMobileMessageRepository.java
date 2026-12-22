package com.school.erp.communication;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ParentMobileMessageRepository extends JpaRepository<ParentMobileMessage, UUID> {
    boolean existsByReferenceKey(String referenceKey);
    List<ParentMobileMessage> findTop100BySchoolIdOrderBySentAtDesc(UUID schoolId);
    List<ParentMobileMessage> findTop50ByGuardianIdOrderBySentAtDesc(UUID guardianId);
}
