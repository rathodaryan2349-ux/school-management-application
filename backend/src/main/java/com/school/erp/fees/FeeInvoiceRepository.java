package com.school.erp.fees;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface FeeInvoiceRepository extends JpaRepository<FeeInvoice, UUID> {
    List<FeeInvoice> findBySchoolIdOrderByIssueDateDesc(UUID schoolId);
    List<FeeInvoice> findByStudentIdOrderByIssueDateDesc(UUID studentId);
    List<FeeInvoice> findBySchoolIdAndStatusInOrderByDueDateAsc(UUID schoolId, List<String> statuses);
}
