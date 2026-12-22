package com.school.erp.communication;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class NotificationDispatchService {

    private static final Logger log = LoggerFactory.getLogger(NotificationDispatchService.class);

    private final JavaMailSender mailSender;
    private final boolean mailEnabled;
    private final String mailFrom;
    private final String smsProvider;
    private final String smsApiKey;
    private final String smsWebhookUrl;
    private final String whatsappApiToken;
    private final String whatsappPhoneNumberId;
    private final boolean fcmEnabled;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    public NotificationDispatchService(
            JavaMailSender mailSender,
            @Value("${app.integrations.mail-enabled:false}") boolean mailEnabled,
            @Value("${app.integrations.mail-from:noreply@school.example.edu}") String mailFrom,
            @Value("${app.integrations.sms.provider:disabled}") String smsProvider,
            @Value("${app.integrations.sms.api-key:}") String smsApiKey,
            @Value("${app.integrations.sms.webhook-url:}") String smsWebhookUrl,
            @Value("${app.integrations.whatsapp.api-token:}") String whatsappApiToken,
            @Value("${app.integrations.whatsapp.phone-number-id:}") String whatsappPhoneNumberId,
            @Value("${app.integrations.fcm.enabled:false}") boolean fcmEnabled) {
        this.mailSender = mailSender;
        this.mailEnabled = mailEnabled;
        this.mailFrom = mailFrom;
        this.smsProvider = smsProvider;
        this.smsApiKey = smsApiKey;
        this.smsWebhookUrl = smsWebhookUrl;
        this.whatsappApiToken = whatsappApiToken;
        this.whatsappPhoneNumberId = whatsappPhoneNumberId;
        this.fcmEnabled = fcmEnabled;
    }

    @Async
    public void sendEmailIfConfigured(String to, String subject, String body) {
        if (!mailEnabled || to == null || to.isBlank()) {
            log.debug("Email dispatch skipped (MAIL_ENABLED={}) for recipient {}", mailEnabled, to);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
        } catch (Exception ex) {
            log.warn("SMTP email dispatch failed for {}: {}", to, ex.getMessage());
        }
    }

    public MobileDispatchResult sendMobileMessage(String mobileNumber, String messageBody) {
        if (mobileNumber == null || mobileNumber.isBlank()) {
            return new MobileDispatchResult("SMS", "FAILED", "Missing parent mobile number");
        }
        String normalized = mobileNumber.trim();

        // 1. Live WhatsApp Cloud API if configured
        if (whatsappApiToken != null && !whatsappApiToken.isBlank()
                && whatsappPhoneNumberId != null && !whatsappPhoneNumberId.isBlank()) {
            try {
                String digits = normalized.replaceAll("[^0-9]", "");
                String json = String.format(
                        "{\"messaging_product\":\"whatsapp\",\"to\":\"%s\",\"type\":\"text\",\"text\":{\"body\":%s}}",
                        digits, toJsonString(messageBody));
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create("https://graph.facebook.com/v19.0/" + whatsappPhoneNumberId + "/messages"))
                        .header("Authorization", "Bearer " + whatsappApiToken)
                        .header("Content-Type", "application/json")
                        .timeout(Duration.ofSeconds(10))
                        .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                        .build();
                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                    return new MobileDispatchResult("WHATSAPP", "SENT", "Dispatched via WhatsApp Cloud API");
                }
                log.warn("WhatsApp dispatch returned HTTP {} for {}", resp.statusCode(), normalized);
                return new MobileDispatchResult("WHATSAPP", "FAILED", "WhatsApp HTTP " + resp.statusCode());
            } catch (Exception ex) {
                log.warn("WhatsApp dispatch failed for {}: {}", normalized, ex.getMessage());
                return new MobileDispatchResult("WHATSAPP", "FAILED", ex.getMessage());
            }
        }

        // 2. Live HTTP SMS Webhook gateway if configured
        if ("webhook".equalsIgnoreCase(smsProvider) && smsWebhookUrl != null && !smsWebhookUrl.isBlank()) {
            try {
                String json = String.format("{\"to\":%s,\"message\":%s}",
                        toJsonString(normalized), toJsonString(messageBody));
                HttpRequest.Builder builder = HttpRequest.newBuilder()
                        .uri(URI.create(smsWebhookUrl))
                        .header("Content-Type", "application/json")
                        .timeout(Duration.ofSeconds(10))
                        .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
                if (smsApiKey != null && !smsApiKey.isBlank()) {
                    builder.header("Authorization", "Bearer " + smsApiKey);
                }
                HttpResponse<String> resp = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                    return new MobileDispatchResult("SMS", "SENT", "Dispatched via SMS gateway webhook");
                }
                return new MobileDispatchResult("SMS", "FAILED", "SMS gateway HTTP " + resp.statusCode());
            } catch (Exception ex) {
                log.warn("SMS webhook dispatch failed for {}: {}", normalized, ex.getMessage());
                return new MobileDispatchResult("SMS", "FAILED", ex.getMessage());
            }
        }

        // 3. Safe local/sandbox audit mode when external SMS/WhatsApp credentials are not set
        log.info("[MOBILE ALERT -> {}] {}", normalized, messageBody);
        return new MobileDispatchResult("SMS", "LOGGED_LOCAL",
                "Recorded in mobile alert log & parent portal (configure SMS_PROVIDER=webhook or WHATSAPP_API_TOKEN for live carrier delivery)");
    }

    private static String toJsonString(String value) {
        if (value == null) return "\"\"";
        return "\"" + value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "") + "\"";
    }

    public String getIntegrationStatusSummary() {
        return String.format("mail=%s, sms=%s, fcm=%s", mailEnabled, smsProvider, fcmEnabled);
    }

    public record MobileDispatchResult(String channel, String status, String detail) {}
}
