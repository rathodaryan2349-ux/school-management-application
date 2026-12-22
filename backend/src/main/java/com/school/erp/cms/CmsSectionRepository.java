package com.school.erp.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CmsSectionRepository extends JpaRepository<CmsSection, UUID> {
    List<CmsSection> findBySchoolIdAndStatusOrderByDisplayOrderAsc(UUID schoolId, String status);
    List<CmsSection> findBySchoolIdOrderByDisplayOrderAsc(UUID schoolId);
    Optional<CmsSection> findBySchoolIdAndSectionKey(UUID schoolId, String sectionKey);
}
