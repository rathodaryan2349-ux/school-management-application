package com.school.erp.school;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface BranchRepository extends JpaRepository<Branch, UUID> {
    List<Branch> findBySchoolIdAndDeletedAtIsNullOrderByMainBranchDescNameAsc(UUID schoolId);
}
