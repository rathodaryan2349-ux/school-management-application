package com.school.erp.fees;

import com.school.erp.exception.BusinessRuleException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Service
public class PaymentGatewayService {

    private final boolean razorpayEnabled;
    private final String razorpayKeyId;
    private final String razorpayKeySecret;
    private final String razorpayWebhookSecret;

    public PaymentGatewayService(
            @Value("${app.integrations.razorpay.enabled:false}") boolean razorpayEnabled,
            @Value("${app.integrations.razorpay.key-id:}") String razorpayKeyId,
            @Value("${app.integrations.razorpay.key-secret:}") String razorpayKeySecret,
            @Value("${app.integrations.razorpay.webhook-secret:}") String razorpayWebhookSecret) {
        this.razorpayEnabled = razorpayEnabled;
        this.razorpayKeyId = razorpayKeyId;
        this.razorpayKeySecret = razorpayKeySecret;
        this.razorpayWebhookSecret = razorpayWebhookSecret;
    }

    public boolean isRazorpayConfigured() {
        return razorpayEnabled && !razorpayKeyId.isBlank() && !razorpayKeySecret.isBlank();
    }

    public GatewayOrderResult createOnlineOrder(String invoiceNumber, BigDecimal amount) {
        if (!isRazorpayConfigured()) {
            throw new BusinessRuleException(
                    "Online payment gateway (Razorpay) is not configured in environment variables. " +
                    "Configure RAZORPAY_ENABLED=true, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET, " +
                    "or record bank/UPI/cash payments via the Accounts Desk.");
        }
        // Real gateway API integration hook: when Razorpay credentials are configured,
        // create an order via https://api.razorpay.com/v1/orders with Basic Auth (keyId:keySecret).
        return new GatewayOrderResult("RAZORPAY", razorpayKeyId, "order_" + invoiceNumber, amount);
    }

    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature) {
        if (!isRazorpayConfigured() || orderId == null || paymentId == null || signature == null) {
            return false;
        }
        String payload = orderId + "|" + paymentId;
        return constantTimeEquals(hmacSha256Hex(payload, razorpayKeySecret), signature);
    }

    public boolean verifyWebhookSignature(String rawBody, String signatureHeader) {
        if (razorpayWebhookSecret == null || razorpayWebhookSecret.isBlank() || signatureHeader == null) {
            return false;
        }
        String computed = hmacSha256Hex(rawBody, razorpayWebhookSecret);
        return constantTimeEquals(computed, signatureHeader);
    }

    public static String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("HMAC-SHA256 computation failed", e);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8));
    }

    public record GatewayOrderResult(String provider, String keyId, String orderId, BigDecimal amount) {}
}
