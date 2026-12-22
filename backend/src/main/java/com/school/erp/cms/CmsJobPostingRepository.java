package com.school.erp.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CmsJobPostingRepository extends JpaRepository<CmsJobPosting, UUID> {
    List<CmsJobPosting> findBySchoolIdAndStatusOrderByCreatedAtDesc(UUID schoolId, String status);
    List<CmsJobPosting> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
