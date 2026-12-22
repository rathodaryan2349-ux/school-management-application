package com.school.erp.fees;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.school.erp.common.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/webhooks")
public class WebhookController {

    private final PaymentGatewayService gatewayService;
    private final FeeService feeService;
    private final ObjectMapper objectMapper;

    public WebhookController(PaymentGatewayService gatewayService,
                             FeeService feeService,
                             ObjectMapper objectMapper) {
        this.gatewayService = gatewayService;
        this.feeService = feeService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/razorpay")
    public ResponseEntity<ApiResponse<String>> handleRazorpayWebhook(
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestBody String rawPayload) {
        if (!gatewayService.verifyWebhookSignature(rawPayload, signature)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.error("Invalid webhook signature"));
        }
        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            String event = root.path("event").asText("");
            if ("payment.captured".equals(event)) {
                JsonNode entity = root.path("payload").path("payment").path("entity");
                String orderId = entity.path("order_id").asText(null);
                String paymentId = entity.path("id").asText(null);
                if (orderId != null && paymentId != null) {
                    feeService.handleVerifiedWebhookPayment(orderId, paymentId);
                }
            }
            return ResponseEntity.ok(ApiResponse.ok("Webhook verified", event));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Malformed webhook payload: " + e.getClass().getSimpleName()));
        }
    }
}
