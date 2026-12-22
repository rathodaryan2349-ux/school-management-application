package com.school.erp.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CmsTestimonialRepository extends JpaRepository<CmsTestimonial, UUID> {
    List<CmsTestimonial> findBySchoolIdAndStatusOrderByCreatedAtDesc(UUID schoolId, String status);
    List<CmsTestimonial> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
