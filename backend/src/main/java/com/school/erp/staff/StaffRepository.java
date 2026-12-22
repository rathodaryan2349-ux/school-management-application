package com.school.erp.staff;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StaffRepository extends JpaRepository<Staff, UUID> {
    Optional<Staff> findByUserIdAndDeletedAtIsNull(UUID userId);
    Page<Staff> findBySchoolIdAndDeletedAtIsNullOrderByJoiningDateDesc(UUID schoolId, Pageable pageable);
    List<Staff> findBySchoolIdAndTeacherTrueAndDeletedAtIsNull(UUID schoolId);
    List<Staff> findBySchoolIdAndTeacherTrueAndShowOnWebsiteTrueAndDeletedAtIsNull(UUID schoolId);
    long countBySchoolIdAndDeletedAtIsNull(UUID schoolId);
    long countBySchoolIdAndTeacherTrueAndDeletedAtIsNull(UUID schoolId);
}
