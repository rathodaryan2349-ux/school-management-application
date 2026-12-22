package com.school.erp.academic;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SyllabusItemRepository extends JpaRepository<SyllabusItem, UUID> {
    List<SyllabusItem> findBySchoolIdAndClassIdOrderByUnitNumberAsc(UUID schoolId, UUID classId);
    List<SyllabusItem> findBySchoolIdOrderByClassIdAscUnitNumberAsc(UUID schoolId);
}
