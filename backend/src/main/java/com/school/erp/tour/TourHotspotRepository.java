package com.school.erp.tour;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TourHotspotRepository extends JpaRepository<TourHotspot, UUID> {
    List<TourHotspot> findByLocationIdInOrderBySortOrderAsc(List<UUID> locationIds);
    List<TourHotspot> findByLocationIdOrderBySortOrderAsc(UUID locationId);
}
