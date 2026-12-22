package com.school.erp.student;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GuardianRepository extends JpaRepository<Guardian, UUID> {
    Optional<Guardian> findByUserIdAndDeletedAtIsNull(UUID userId);
    List<Guardian> findBySchoolIdAndDeletedAtIsNullOrderByFullNameAsc(UUID schoolId);
    Optional<Guardian> findBySchoolIdAndPhoneAndDeletedAtIsNull(UUID schoolId, String phone);
}
