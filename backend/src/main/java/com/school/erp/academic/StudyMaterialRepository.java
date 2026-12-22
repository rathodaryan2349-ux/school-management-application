package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface StudyMaterialRepository extends JpaRepository<StudyMaterial, UUID> {
    List<StudyMaterial> findBySchoolIdAndClassIdOrderByCreatedAtDesc(UUID schoolId, UUID classId);
    List<StudyMaterial> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
