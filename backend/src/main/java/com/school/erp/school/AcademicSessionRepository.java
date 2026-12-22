package com.school.erp.school;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AcademicSessionRepository extends JpaRepository<AcademicSession, UUID> {
    List<AcademicSession> findBySchoolIdOrderByStartDateDesc(UUID schoolId);
    Optional<AcademicSession> findBySchoolIdAndCurrentTrue(UUID schoolId);
}
