package com.school.erp.fees;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface FeeInvoiceItemRepository extends JpaRepository<FeeInvoiceItem, UUID> {
    List<FeeInvoiceItem> findByInvoiceId(UUID invoiceId);
}
