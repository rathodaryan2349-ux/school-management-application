package com.school.erp.student;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StudentRepository extends JpaRepository<Student, UUID> {
    Optional<Student> findByUserIdAndDeletedAtIsNull(UUID userId);
    Optional<Student> findBySchoolIdAndAdmissionNumberAndDeletedAtIsNull(UUID schoolId, String admissionNumber);
    List<Student> findBySchoolIdAndCurrentClassIdAndDeletedAtIsNullOrderByFirstNameAsc(UUID schoolId, UUID classId);
    long countBySchoolIdAndStatusAndDeletedAtIsNull(UUID schoolId, String status);
    long countBySchoolIdAndDeletedAtIsNull(UUID schoolId);

    @Query("""
            SELECT s FROM Student s
            WHERE s.schoolId = :schoolId AND s.deletedAt IS NULL
              AND (:classId IS NULL OR s.currentClassId = :classId)
              AND (:status IS NULL OR :status = '' OR s.status = :status)
              AND (:search IS NULL OR :search = '' OR
                   LOWER(s.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(COALESCE(s.lastName, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(s.admissionNumber) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY s.createdAt DESC
            """)
    Page<Student> searchStudents(
            @Param("schoolId") UUID schoolId,
            @Param("classId") UUID classId,
            @Param("status") String status,
            @Param("search") String search,
            Pageable pageable);
}
