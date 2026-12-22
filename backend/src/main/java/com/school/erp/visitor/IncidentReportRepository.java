package com.school.erp.visitor;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface IncidentReportRepository extends JpaRepository<IncidentReport, UUID> {
    List<IncidentReport> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
}
