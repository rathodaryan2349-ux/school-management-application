package com.school.erp.fees;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    List<Payment> findBySchoolIdOrderByCreatedAtDesc(UUID schoolId);
    List<Payment> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
    List<Payment> findByInvoiceIdOrderByCreatedAtDesc(UUID invoiceId);
    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);
}
