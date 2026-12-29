package com.school.erp.studentportal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CertificateRequestRepository extends JpaRepository<CertificateRequest, UUID> {
    List<CertificateRequest> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    List<CertificateRequest> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
