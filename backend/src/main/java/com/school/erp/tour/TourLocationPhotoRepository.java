package com.school.erp.tour;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TourLocationPhotoRepository extends JpaRepository<TourLocationPhoto, UUID> {
    List<TourLocationPhoto> findByLocationIdInOrderBySortOrderAscCreatedAtAsc(List<UUID> locationIds);
    List<TourLocationPhoto> findByLocationIdOrderBySortOrderAscCreatedAtAsc(UUID locationId);
}
