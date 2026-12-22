package com.school.erp.fees;

import com.school.erp.common.ApiResponse;
import com.school.erp.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class FeeController {

    private final FeeService feeService;

    public FeeController(FeeService feeService) {
        this.feeService = feeService;
    }

    @GetMapping("/fees/categories")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<FeeCategory>> listCategories(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(feeService.listCategories(principal.getSchoolId()));
    }

    @PostMapping("/fees/categories")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<FeeCategory> createCategory(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.CategoryDto dto) {
        return ApiResponse.ok("Fee category created", feeService.createCategory(principal.getSchoolId(), dto));
    }

    @GetMapping("/fees/structures")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<FeeStructure>> listStructures(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID classId) {
        return ApiResponse.ok(feeService.listStructures(principal.getSchoolId(), classId));
    }

    @PostMapping("/fees/structures")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<FeeStructure> createStructure(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.StructureDto dto) {
        return ApiResponse.ok("Fee structure created", feeService.createStructure(principal.getSchoolId(), dto));
    }

    @GetMapping("/fees/invoices")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<FeeInvoice>> listInvoices(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID studentId) {
        return ApiResponse.ok(feeService.listInvoices(principal, studentId));
    }

    @PostMapping("/fees/invoices")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<FeeService.InvoiceDetailDto> createInvoice(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.CreateInvoiceDto dto) {
        return ApiResponse.ok("Fee invoice generated", feeService.createInvoice(principal.getSchoolId(), dto));
    }

    @GetMapping("/payments")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<List<Payment>> listPayments(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) UUID studentId) {
        return ApiResponse.ok(feeService.listPayments(principal, studentId));
    }

    @PostMapping("/payments/offline")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<Payment> recordOfflinePayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.RecordOfflinePaymentDto dto) {
        return ApiResponse.ok("Payment recorded", feeService.recordOfflinePayment(principal, dto));
    }

    @PostMapping("/payments/online/initiate/{invoiceId}")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<PaymentGatewayService.GatewayOrderResult> initiateOnlinePayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID invoiceId) {
        return ApiResponse.ok(feeService.initiateOnlinePayment(principal, invoiceId));
    }

    @PostMapping("/payments/online/verify")
    @PreAuthorize("isAuthenticated()")
    public ApiResponse<Payment> verifyOnlinePayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.VerifyOnlinePaymentDto dto) {
        return ApiResponse.ok("Payment verified", feeService.verifyOnlinePayment(principal, dto));
    }

    @GetMapping("/payments/{paymentId}/receipt")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<byte[]> downloadReceipt(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID paymentId) {
        byte[] pdf = feeService.downloadReceiptPdf(principal, paymentId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"fee-receipt-" + paymentId + ".pdf\"")
                .body(pdf);
    }

    @GetMapping("/fees/refunds")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT')")
    public ApiResponse<List<Refund>> listRefunds(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(feeService.listRefunds(principal.getSchoolId()));
    }

    @PostMapping("/fees/refunds")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<Refund> processRefund(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.RefundRequestDto dto) {
        return ApiResponse.ok("Refund processed", feeService.processRefund(principal, dto));
    }

    @GetMapping("/fees/expenses")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','PRINCIPAL','ACCOUNTANT')")
    public ApiResponse<List<Expense>> listExpenses(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.ok(feeService.listExpenses(principal.getSchoolId()));
    }

    @PostMapping("/fees/expenses")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','SCHOOL_ADMIN','ACCOUNTANT')")
    public ApiResponse<Expense> recordExpense(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody FeeService.ExpenseDto dto) {
        return ApiResponse.ok("Expense recorded", feeService.recordExpense(principal, dto));
    }
}
