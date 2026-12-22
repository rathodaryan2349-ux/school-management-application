package com.school.erp.student;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {
    List<Enrollment> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    Optional<Enrollment> findByStudentIdAndSessionId(UUID studentId, UUID sessionId);
}
