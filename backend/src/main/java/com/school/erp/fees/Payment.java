package com.school.erp.fees;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "payments")
public class Payment extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "invoice_id", nullable = false)
    private UUID invoiceId;
    @Column(name = "student_id", nullable = false)
    private UUID studentId;
    @Column(name = "receipt_number", nullable = false, length = 50)
    private String receiptNumber;
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;
    @Column(name = "payment_method", nullable = false, length = 40)
    private String paymentMethod;
    @Column(name = "gateway_provider", length = 40)
    private String gatewayProvider;
    @Column(name = "gateway_order_id", length = 120)
    private String gatewayOrderId;
    @Column(name = "gateway_payment_id", length = 120)
    private String gatewayPaymentId;
    @Column(name = "gateway_signature", length = 255)
    private String gatewaySignature;
    @Column(name = "transaction_reference", length = 120)
    private String transactionReference;
    @Column(nullable = false, length = 30)
    private String status = "PENDING";
    @Column(name = "verified_via_webhook", nullable = false)
    private boolean verifiedViaWebhook = false;
    @Column(name = "paid_at")
    private Instant paidAt;
    @Column(name = "recorded_by")
    private UUID recordedBy;
    @Column(columnDefinition = "TEXT")
    private String remarks;

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public UUID getInvoiceId() { return invoiceId; }
    public void setInvoiceId(UUID invoiceId) { this.invoiceId = invoiceId; }
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public String getReceiptNumber() { return receiptNumber; }
    public void setReceiptNumber(String receiptNumber) { this.receiptNumber = receiptNumber; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getGatewayProvider() { return gatewayProvider; }
    public void setGatewayProvider(String gatewayProvider) { this.gatewayProvider = gatewayProvider; }
    public String getGatewayOrderId() { return gatewayOrderId; }
    public void setGatewayOrderId(String gatewayOrderId) { this.gatewayOrderId = gatewayOrderId; }
    public String getGatewayPaymentId() { return gatewayPaymentId; }
    public void setGatewayPaymentId(String gatewayPaymentId) { this.gatewayPaymentId = gatewayPaymentId; }
    public String getGatewaySignature() { return gatewaySignature; }
    public void setGatewaySignature(String gatewaySignature) { this.gatewaySignature = gatewaySignature; }
    public String getTransactionReference() { return transactionReference; }
    public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isVerifiedViaWebhook() { return verifiedViaWebhook; }
    public void setVerifiedViaWebhook(boolean verifiedViaWebhook) { this.verifiedViaWebhook = verifiedViaWebhook; }
    public Instant getPaidAt() { return paidAt; }
    public void setPaidAt(Instant paidAt) { this.paidAt = paidAt; }
    public UUID getRecordedBy() { return recordedBy; }
    public void setRecordedBy(UUID recordedBy) { this.recordedBy = recordedBy; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
}
