package com.school.erp.payroll;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PayrollRunRepository extends JpaRepository<PayrollRun, UUID> {
    List<PayrollRun> findBySchoolIdOrderByPayYearDescPayMonthDesc(UUID schoolId);
    Optional<PayrollRun> findBySchoolIdAndPayMonthAndPayYear(UUID schoolId, int payMonth, int payYear);
}
