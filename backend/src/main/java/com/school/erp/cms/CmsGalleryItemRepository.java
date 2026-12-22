package com.school.erp.cms;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CmsGalleryItemRepository extends JpaRepository<CmsGalleryItem, UUID> {
    List<CmsGalleryItem> findBySchoolIdAndStatusOrderByDisplayOrderAsc(UUID schoolId, String status);
    List<CmsGalleryItem> findBySchoolIdOrderByDisplayOrderAsc(UUID schoolId);
}
