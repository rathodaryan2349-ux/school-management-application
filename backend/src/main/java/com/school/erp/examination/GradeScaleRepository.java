package com.school.erp.examination;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface GradeScaleRepository extends JpaRepository<GradeScale, UUID> {
    List<GradeScale> findBySchoolIdOrderByMinPercentageDesc(UUID schoolId);
}
