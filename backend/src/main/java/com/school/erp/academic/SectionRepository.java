package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SectionRepository extends JpaRepository<Section, UUID> {
    List<Section> findBySchoolIdAndClassIdAndActiveTrueOrderByNameAsc(UUID schoolId, UUID classId);
    List<Section> findBySchoolIdAndActiveTrueOrderByNameAsc(UUID schoolId);
}
