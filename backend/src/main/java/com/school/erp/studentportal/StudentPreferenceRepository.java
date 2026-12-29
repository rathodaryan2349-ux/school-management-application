package com.school.erp.studentportal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface StudentPreferenceRepository extends JpaRepository<StudentPreference, UUID> {
    Optional<StudentPreference> findByUserId(UUID userId);
}
