package com.school.erp.tour;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TourBookConfigRepository extends JpaRepository<TourBookConfig, UUID> {
    Optional<TourBookConfig> findBySchoolId(UUID schoolId);
}
