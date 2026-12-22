package com.school.erp.fees;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface FeeStructureRepository extends JpaRepository<FeeStructure, UUID> {
    List<FeeStructure> findBySchoolIdAndActiveTrueOrderByNameAsc(UUID schoolId);
    List<FeeStructure> findBySchoolIdAndClassIdAndActiveTrue(UUID schoolId, UUID classId);
}
