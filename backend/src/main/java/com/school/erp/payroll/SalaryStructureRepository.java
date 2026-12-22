package com.school.erp.payroll;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SalaryStructureRepository extends JpaRepository<SalaryStructure, UUID> {
    List<SalaryStructure> findBySchoolId(UUID schoolId);
    Optional<SalaryStructure> findByStaffId(UUID staffId);
}
