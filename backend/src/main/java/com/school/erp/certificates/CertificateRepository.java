package com.school.erp.certificates;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CertificateRepository extends JpaRepository<Certificate, UUID> {
    List<Certificate> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
    List<Certificate> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    Optional<Certificate> findByVerificationCode(String verificationCode);
}
