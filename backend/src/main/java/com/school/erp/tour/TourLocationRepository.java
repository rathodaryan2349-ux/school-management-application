package com.school.erp.tour;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TourLocationRepository extends JpaRepository<TourLocation, UUID> {
    List<TourLocation> findBySchoolIdAndPublishedTrueOrderBySortOrderAscCreatedAtAsc(UUID schoolId);
    List<TourLocation> findBySchoolIdOrderBySortOrderAscCreatedAtAsc(UUID schoolId);
    Optional<TourLocation> findBySchoolIdAndSlug(UUID schoolId, String slug);
}
