package com.school.erp.admission;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AdmissionEnquiryRepository extends JpaRepository<AdmissionEnquiry, UUID> {
    Page<AdmissionEnquiry> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId, Pageable pageable);
    long countBySchoolIdAndStatus(UUID schoolId, String status);
}
