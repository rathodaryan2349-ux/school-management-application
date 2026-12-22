package com.school.erp.fees;

import com.school.erp.audit.AuditService;
import com.school.erp.communication.ParentMobileAlertService;
import com.school.erp.exception.BusinessRuleException;
import com.school.erp.exception.ResourceNotFoundException;
import com.school.erp.exception.UnauthorizedAccessException;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import com.school.erp.security.SecurityGuard;
import com.school.erp.security.UserPrincipal;
import com.school.erp.student.Student;
import com.school.erp.student.StudentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class FeeService {

    private final FeeCategoryRepository categoryRepository;
    private final FeeStructureRepository structureRepository;
    private final FeeInvoiceRepository invoiceRepository;
    private final FeeInvoiceItemRepository itemRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final ExpenseRepository expenseRepository;
    private final StudentRepository studentRepository;
    private final SchoolService schoolService;
    private final PaymentGatewayService gatewayService;
    private final PdfReceiptService pdfReceiptService;
    private final SecurityGuard securityGuard;
    private final AuditService auditService;
    private final ParentMobileAlertService parentMobileAlertService;

    public FeeService(FeeCategoryRepository categoryRepository,
                      FeeStructureRepository structureRepository,
                      FeeInvoiceRepository invoiceRepository,
                      FeeInvoiceItemRepository itemRepository,
                      PaymentRepository paymentRepository,
                      RefundRepository refundRepository,
                      ExpenseRepository expenseRepository,
                      StudentRepository studentRepository,
                      SchoolService schoolService,
                      PaymentGatewayService gatewayService,
                      PdfReceiptService pdfReceiptService,
                      SecurityGuard securityGuard,
                      AuditService auditService,
                      ParentMobileAlertService parentMobileAlertService) {
        this.categoryRepository = categoryRepository;
        this.structureRepository = structureRepository;
        this.invoiceRepository = invoiceRepository;
        this.itemRepository = itemRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.expenseRepository = expenseRepository;
        this.studentRepository = studentRepository;
        this.schoolService = schoolService;
        this.gatewayService = gatewayService;
        this.pdfReceiptService = pdfReceiptService;
        this.securityGuard = securityGuard;
        this.auditService = auditService;
        this.parentMobileAlertService = parentMobileAlertService;
    }

    @Transactional(readOnly = true)
    public List<FeeCategory> listCategories(UUID schoolId) {
        return categoryRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId);
    }

    @Transactional
    public FeeCategory createCategory(UUID schoolId, CategoryDto dto) {
        FeeCategory c = new FeeCategory();
        c.setSchoolId(schoolId);
        c.setCode(dto.code().trim().toUpperCase());
        c.setName(dto.name().trim());
        c.setDescription(dto.description());
        return categoryRepository.save(c);
    }

    @Transactional(readOnly = true)
    public List<FeeStructure> listStructures(UUID schoolId, UUID classId) {
        return classId != null
                ? structureRepository.findBySchoolIdAndClassIdAndActiveTrue(schoolId, classId)
                : structureRepository.findBySchoolIdAndActiveTrueOrderByNameAsc(schoolId);
    }

    @Transactional
    public FeeStructure createStructure(UUID schoolId, StructureDto dto) {
        UUID sessionId = dto.sessionId() != null ? dto.sessionId() : schoolService.getCurrentSession(schoolId).getId();
        FeeStructure fs = new FeeStructure();
        fs.setSchoolId(schoolId);
        fs.setSessionId(sessionId);
        fs.setClassId(dto.classId());
        fs.setCategoryId(dto.categoryId());
        fs.setName(dto.name().trim());
        fs.setAmount(dto.amount());
        fs.setFrequency(dto.frequency() == null ? "MONTHLY" : dto.frequency().toUpperCase());
        fs.setDueDay(dto.dueDay() != null ? dto.dueDay() : 10);
        return structureRepository.save(fs);
    }

    @Transactional(readOnly = true)
    public List<FeeInvoice> listInvoices(UserPrincipal principal, UUID studentId) {
        if (studentId != null) {
            if (!securityGuard.canAccessStudent(principal, studentId)) {
                throw new UnauthorizedAccessException("Not authorized to view invoices for this student");
            }
            return invoiceRepository.findByStudentIdOrderByIssueDateDesc(studentId);
        }
        if (principal.hasRole("STUDENT") || principal.hasRole("PARENT")) {
            List<UUID> ids = securityGuard.getLinkedStudentIds(principal);
            return ids.stream()
                    .flatMap(id -> invoiceRepository.findByStudentIdOrderByIssueDateDesc(id).stream())
                    .toList();
        }
        return invoiceRepository.findBySchoolIdOrderByIssueDateDesc(principal.getSchoolId());
    }

    @Transactional
    public InvoiceDetailDto createInvoice(UUID schoolId, CreateInvoiceDto dto) {
        studentRepository.findById(dto.studentId())
                .filter(s -> s.getSchoolId().equals(schoolId))
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        UUID sessionId = schoolService.getCurrentSession(schoolId).getId();
        BigDecimal subtotal = dto.items().stream().map(InvoiceItemDto::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discount = dto.discountAmount() != null ? dto.discountAmount() : BigDecimal.ZERO;
        BigDecimal scholarship = dto.scholarshipAmount() != null ? dto.scholarshipAmount() : BigDecimal.ZERO;
        BigDecimal total = subtotal.subtract(discount).subtract(scholarship).max(BigDecimal.ZERO);

        FeeInvoice invoice = new FeeInvoice();
        invoice.setSchoolId(schoolId);
        invoice.setSessionId(sessionId);
        invoice.setStudentId(dto.studentId());
        invoice.setInvoiceNumber("INV-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        invoice.setBillingPeriod(dto.billingPeriod().trim());
        invoice.setIssueDate(dto.issueDate() != null ? dto.issueDate() : LocalDate.now());
        invoice.setDueDate(dto.dueDate());
        invoice.setSubtotalAmount(subtotal);
        invoice.setDiscountAmount(discount);
        invoice.setScholarshipAmount(scholarship);
        invoice.setTotalAmount(total);
        invoice.setPaidAmount(BigDecimal.ZERO);
        invoice.setStatus(total.compareTo(BigDecimal.ZERO) == 0 ? "PAID" : "UNPAID");
        invoice.setNotes(dto.notes());
        FeeInvoice saved = invoiceRepository.save(invoice);

        List<FeeInvoiceItem> savedItems = dto.items().stream().map(it -> {
            FeeInvoiceItem item = new FeeInvoiceItem();
            item.setInvoiceId(saved.getId());
            item.setCategoryId(it.categoryId());
            item.setDescription(it.description().trim());
            item.setAmount(it.amount());
            return itemRepository.save(item);
        }).toList();

        parentMobileAlertService.sendFeeDueReminderForInvoice(saved);

        return new InvoiceDetailDto(saved, savedItems);
    }

    @Transactional
    public Payment recordOfflinePayment(UserPrincipal principal, RecordOfflinePaymentDto dto) {
        FeeInvoice invoice = invoiceRepository.findById(dto.invoiceId())
                .filter(i -> i.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));

        BigDecimal remaining = invoice.getTotalAmount().subtract(invoice.getPaidAmount());
        if (dto.amount().compareTo(remaining) > 0) {
            throw new BusinessRuleException("Payment exceeds remaining invoice balance (" + remaining + ")");
        }

        Payment payment = new Payment();
        payment.setSchoolId(principal.getSchoolId());
        payment.setInvoiceId(invoice.getId());
        payment.setStudentId(invoice.getStudentId());
        payment.setReceiptNumber("RCP-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        payment.setAmount(dto.amount());
        payment.setPaymentMethod(dto.paymentMethod().trim().toUpperCase());
        payment.setTransactionReference(dto.transactionReference());
        payment.setStatus("SUCCESS");
        payment.setPaidAt(Instant.now());
        payment.setRecordedBy(principal.getUserId());
        payment.setRemarks(dto.remarks());
        Payment saved = paymentRepository.save(payment);

        BigDecimal newPaid = invoice.getPaidAmount().add(dto.amount());
        invoice.setPaidAmount(newPaid);
        invoice.setStatus(newPaid.compareTo(invoice.getTotalAmount()) >= 0 ? "PAID" : "PARTIAL");
        invoiceRepository.save(invoice);

        auditService.log(principal.getSchoolId(), principal.getUserId(), principal.getUsername(),
                "FEE_PAYMENT_RECORDED", "PAYMENT", saved.getId().toString(),
                "Receipt " + saved.getReceiptNumber() + " amount " + saved.getAmount(), null);
        return saved;
    }

    @Transactional
    public PaymentGatewayService.GatewayOrderResult initiateOnlinePayment(UserPrincipal principal, UUID invoiceId) {
        FeeInvoice invoice = invoiceRepository.findById(invoiceId)
                .filter(i -> i.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        if (!securityGuard.canAccessStudent(principal, invoice.getStudentId())) {
            throw new UnauthorizedAccessException("Not authorized to pay this invoice");
        }
        BigDecimal remaining = invoice.getTotalAmount().subtract(invoice.getPaidAmount());
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Invoice is already settled");
        }
        return gatewayService.createOnlineOrder(invoice.getInvoiceNumber(), remaining);
    }

    @Transactional
    public Payment verifyOnlinePayment(UserPrincipal principal, VerifyOnlinePaymentDto dto) {
        FeeInvoice invoice = invoiceRepository.findById(dto.invoiceId())
                .filter(i -> i.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        if (!securityGuard.canAccessStudent(principal, invoice.getStudentId())) {
            throw new UnauthorizedAccessException("Not authorized");
        }
        if (!gatewayService.verifyPaymentSignature(dto.orderId(), dto.paymentId(), dto.signature())) {
            throw new BusinessRuleException("Payment gateway signature verification failed");
        }
        BigDecimal remaining = invoice.getTotalAmount().subtract(invoice.getPaidAmount());
        Payment payment = new Payment();
        payment.setSchoolId(principal.getSchoolId());
        payment.setInvoiceId(invoice.getId());
        payment.setStudentId(invoice.getStudentId());
        payment.setReceiptNumber("RCP-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        payment.setAmount(remaining);
        payment.setPaymentMethod("RAZORPAY");
        payment.setGatewayProvider("RAZORPAY");
        payment.setGatewayOrderId(dto.orderId());
        payment.setGatewayPaymentId(dto.paymentId());
        payment.setGatewaySignature(dto.signature());
        payment.setStatus("SUCCESS");
        payment.setVerifiedViaWebhook(false);
        payment.setPaidAt(Instant.now());
        payment.setRecordedBy(principal.getUserId());
        Payment saved = paymentRepository.save(payment);

        invoice.setPaidAmount(invoice.getTotalAmount());
        invoice.setStatus("PAID");
        invoiceRepository.save(invoice);
        return saved;
    }

    @Transactional
    public void handleVerifiedWebhookPayment(String orderId, String paymentId) {
        paymentRepository.findByGatewayOrderId(orderId).ifPresent(p -> {
            p.setGatewayPaymentId(paymentId);
            p.setVerifiedViaWebhook(true);
            p.setStatus("SUCCESS");
            if (p.getPaidAt() == null) {
                p.setPaidAt(Instant.now());
            }
            paymentRepository.save(p);
        });
    }

    @Transactional(readOnly = true)
    public byte[] downloadReceiptPdf(UserPrincipal principal, UUID paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .filter(p -> p.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Payment receipt not found"));
        if (!securityGuard.canAccessStudent(principal, payment.getStudentId())) {
            throw new UnauthorizedAccessException("Not authorized to download this receipt");
        }
        FeeInvoice invoice = invoiceRepository.findById(payment.getInvoiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        Student student = studentRepository.findById(payment.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        School school = schoolService.getSchoolProfile(principal.getSchoolId());
        List<FeeInvoiceItem> items = itemRepository.findByInvoiceId(invoice.getId());
        return pdfReceiptService.generateFeeReceipt(school, student, invoice, payment, items);
    }

    @Transactional(readOnly = true)
    public List<Payment> listPayments(UserPrincipal principal, UUID studentId) {
        if (studentId != null) {
            if (!securityGuard.canAccessStudent(principal, studentId)) {
                throw new UnauthorizedAccessException("Not authorized");
            }
            return paymentRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        }
        if (principal.hasRole("STUDENT") || principal.hasRole("PARENT")) {
            return securityGuard.getLinkedStudentIds(principal).stream()
                    .flatMap(id -> paymentRepository.findByStudentIdOrderByCreatedAtDesc(id).stream())
                    .toList();
        }
        return paymentRepository.findBySchoolIdOrderByCreatedAtDesc(principal.getSchoolId());
    }

    @Transactional
    public Refund processRefund(UserPrincipal principal, RefundRequestDto dto) {
        Payment payment = paymentRepository.findById(dto.paymentId())
                .filter(p -> p.getSchoolId().equals(principal.getSchoolId()))
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        if (dto.amount().compareTo(payment.getAmount()) > 0) {
            throw new BusinessRuleException("Refund amount cannot exceed original payment amount");
        }
        Refund refund = new Refund();
        refund.setSchoolId(principal.getSchoolId());
        refund.setPaymentId(payment.getId());
        refund.setAmount(dto.amount());
        refund.setReason(dto.reason().trim());
        refund.setStatus("PROCESSED");
        refund.setProcessedBy(principal.getUserId());
        refund.setProcessedAt(Instant.now());
        return refundRepository.save(refund);
    }

    @Transactional(readOnly = true)
    public List<Refund> listRefunds(UUID schoolId) {
        return refundRepository.findBySchoolIdOrderByCreatedAtDesc(schoolId);
    }

    @Transactional
    public Expense recordExpense(UserPrincipal principal, ExpenseDto dto) {
        Expense exp = new Expense();
        exp.setSchoolId(principal.getSchoolId());
        exp.setExpenseNumber("EXP-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase());
        exp.setCategory(dto.category().trim().toUpperCase());
        exp.setVendorName(dto.vendorName());
        exp.setDescription(dto.description().trim());
        exp.setAmount(dto.amount());
        exp.setExpenseDate(dto.expenseDate() != null ? dto.expenseDate() : LocalDate.now());
        exp.setPaymentMode(dto.paymentMode() == null ? "BANK_TRANSFER" : dto.paymentMode().toUpperCase());
        exp.setCreatedBy(principal.getUserId());
        exp.setApprovedBy(principal.getUserId());
        exp.setStatus("APPROVED");
        return expenseRepository.save(exp);
    }

    @Transactional(readOnly = true)
    public List<Expense> listExpenses(UUID schoolId) {
        return expenseRepository.findBySchoolIdOrderByExpenseDateDesc(schoolId);
    }

    public record CategoryDto(@NotBlank String code, @NotBlank String name, String description) {}
    public record StructureDto(UUID sessionId, UUID classId, @NotNull UUID categoryId, @NotBlank String name, @NotNull @Positive BigDecimal amount, String frequency, Integer dueDay) {}
    public record InvoiceItemDto(UUID categoryId, @NotBlank String description, @NotNull @Positive BigDecimal amount) {}
    public record CreateInvoiceDto(@NotNull UUID studentId, @NotBlank String billingPeriod, LocalDate issueDate, @NotNull LocalDate dueDate, BigDecimal discountAmount, BigDecimal scholarshipAmount, String notes, @NotEmpty List<@Valid InvoiceItemDto> items) {}
    public record InvoiceDetailDto(FeeInvoice invoice, List<FeeInvoiceItem> items) {}
    public record RecordOfflinePaymentDto(@NotNull UUID invoiceId, @NotNull @Positive BigDecimal amount, @NotBlank String paymentMethod, String transactionReference, String remarks) {}
    public record VerifyOnlinePaymentDto(@NotNull UUID invoiceId, @NotBlank String orderId, @NotBlank String paymentId, @NotBlank String signature) {}
    public record RefundRequestDto(@NotNull UUID paymentId, @NotNull @Positive BigDecimal amount, @NotBlank String reason) {}
    public record ExpenseDto(@NotBlank String category, String vendorName, @NotBlank String description, @NotNull @Positive BigDecimal amount, LocalDate expenseDate, String paymentMode) {}
}
