package com.school.erp.admission;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface AdmissionApplicationRepository extends JpaRepository<AdmissionApplication, UUID> {
    Page<AdmissionApplication> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId, Pageable pageable);
    Page<AdmissionApplication> findBySchoolIdAndStatusOrderByCreatedAtDesc(UUID schoolId, String status, Pageable pageable);
    Optional<AdmissionApplication> findByApplicationNumberAndGuardianPhone(String applicationNumber, String guardianPhone);
    long countBySchoolIdAndStatus(UUID schoolId, String status);
}
