package com.school.erp.examination;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExaminationRepository extends JpaRepository<Examination, UUID> {
    List<Examination> findBySchoolIdOrderByStartDateDesc(UUID schoolId);
    List<Examination> findBySchoolIdAndPublishedTrueOrderByStartDateDesc(UUID schoolId);
}
