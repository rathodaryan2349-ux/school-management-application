package com.school.erp;

import com.school.erp.fees.PaymentGatewayService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PaymentGatewayServiceTest {

    @Test
    void disabledGatewayRejectsOnlineOrderCreation() {
        PaymentGatewayService disabled = new PaymentGatewayService(false, "", "", "");
        assertFalse(disabled.isRazorpayConfigured());
        assertThrows(RuntimeException.class, () -> disabled.createOnlineOrder("INV-1", java.math.BigDecimal.TEN));
    }

    @Test
    void validHmacSignaturePassesAndTamperedFails() {
        PaymentGatewayService service = new PaymentGatewayService(true, "rzp_test", "secret_key", "webhook_secret");
        String orderId = "order_123";
        String paymentId = "pay_456";
        String sig = PaymentGatewayService.hmacSha256Hex(orderId + "|" + paymentId, "secret_key");

        assertTrue(service.verifyPaymentSignature(orderId, paymentId, sig));
        assertFalse(service.verifyPaymentSignature(orderId, paymentId, "tampered_signature"));

        String body = "{\"event\":\"payment.captured\"}";
        String webhookSig = PaymentGatewayService.hmacSha256Hex(body, "webhook_secret");
        assertTrue(service.verifyWebhookSignature(body, webhookSig));
        assertFalse(service.verifyWebhookSignature(body, "invalid"));
    }
}
