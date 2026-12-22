package com.school.erp.fees;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface FeeCategoryRepository extends JpaRepository<FeeCategory, UUID> {
    List<FeeCategory> findBySchoolIdAndActiveTrueOrderByNameAsc(UUID schoolId);
}
