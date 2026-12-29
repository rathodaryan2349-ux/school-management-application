package com.school.erp.studentportal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface StudentProfileChangeRequestRepository extends JpaRepository<StudentProfileChangeRequest, UUID> {
    List<StudentProfileChangeRequest> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    List<StudentProfileChangeRequest> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
