package com.school.erp.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CmsFaqRepository extends JpaRepository<CmsFaq, UUID> {
    List<CmsFaq> findBySchoolIdAndStatusOrderByDisplayOrderAsc(UUID schoolId, String status);
    List<CmsFaq> findBySchoolIdOrderByDisplayOrderAsc(UUID schoolId);
}
