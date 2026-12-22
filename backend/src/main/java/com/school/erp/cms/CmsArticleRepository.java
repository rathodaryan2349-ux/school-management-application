package com.school.erp.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CmsArticleRepository extends JpaRepository<CmsArticle, UUID> {
    List<CmsArticle> findBySchoolIdAndStatusOrderByPublishedAtDesc(UUID schoolId, String status);
    List<CmsArticle> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
