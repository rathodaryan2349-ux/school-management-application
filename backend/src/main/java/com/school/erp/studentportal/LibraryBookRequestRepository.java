package com.school.erp.studentportal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface LibraryBookRequestRepository extends JpaRepository<LibraryBookRequest, UUID> {
    List<LibraryBookRequest> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    List<LibraryBookRequest> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
