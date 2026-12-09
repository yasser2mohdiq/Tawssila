package com.tawssila.backend.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
@RequiredArgsConstructor
public class NotificationDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(NotificationDeliveryService.class);
    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final AtomicBoolean emailWarningLogged = new AtomicBoolean();
    private final AtomicBoolean smsWarningLogged = new AtomicBoolean();

    private final ObjectProvider<JavaMailSender> mailSenders;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.notifications.email.from:}")
    private String mailFrom;

    @Value("${TWILIO_ACCOUNT_SID:}")
    private String twilioAccountSid;

    @Value("${TWILIO_AUTH_TOKEN:}")
    private String twilioAuthToken;

    @Value("${TWILIO_FROM_NUMBER:}")
    private String twilioFrom;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Async
    public void deliver(NotificationDeliveryEvent event) {
        sendEmail(event);
        sendSms(event);
    }

    private void sendEmail(NotificationDeliveryEvent event) {
        if (event.email() == null || event.email().isBlank()) return;
        if (mailHost.isBlank()) {
            if (emailWarningLogged.compareAndSet(false, true)) {
                log.warn("Email notification skipped: configure SPRING_MAIL_HOST and email credentials");
            }
            return;
        }
        JavaMailSender sender = mailSenders.getIfAvailable();
        if (sender == null) {
            log.error("Email notification could not be sent: JavaMailSender is not configured");
            return;
        }
        String from = mailFrom.isBlank() ? mailUsername : mailFrom;
        if (from.isBlank()) {
            log.error("Email notification could not be sent: configure APP_NOTIFICATIONS_EMAIL_FROM");
            return;
        }
        try {
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setFrom(from);
            mail.setTo(event.email());
            mail.setSubject("Tawssila - " + event.type());
            mail.setText(event.message());
            sender.send(mail);
        } catch (RuntimeException exception) {
            log.error("Email notification failed for event type {}", event.type(), exception);
        }
    }

    private void sendSms(NotificationDeliveryEvent event) {
        String recipient = toMoroccanE164(event.telephone());
        if (recipient == null) return;
        if (twilioAccountSid.isBlank() || twilioAuthToken.isBlank() || twilioFrom.isBlank()) {
            if (smsWarningLogged.compareAndSet(false, true)) {
                log.warn("SMS notification skipped: configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM_NUMBER");
            }
            return;
        }
        String form = "To=" + encode(recipient)
                + "&From=" + encode(twilioFrom)
                + "&Body=" + encode(event.message());
        String credentials = Base64.getEncoder().encodeToString(
                (twilioAccountSid + ":" + twilioAuthToken).getBytes(StandardCharsets.UTF_8));
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.twilio.com/2010-04-01/Accounts/"
                            + twilioAccountSid + "/Messages.json"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Basic " + credentials)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();
            HttpResponse<Void> response = HTTP.send(request, HttpResponse.BodyHandlers.discarding());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("SMS notification failed with HTTP status {} for event type {}",
                        response.statusCode(), event.type());
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            log.error("SMS notification interrupted for event type {}", event.type(), exception);
        } catch (IOException | IllegalArgumentException exception) {
            log.error("SMS notification failed for event type {}", event.type(), exception);
        }
    }

    private String toMoroccanE164(String telephone) {
        if (telephone == null || telephone.isBlank()) return null;
        String trimmed = telephone.trim();
        String digits = trimmed.replaceAll("\\D", "");
        String normalized = trimmed.startsWith("+")
                ? "+" + digits
                : digits.startsWith("212")
                    ? "+" + digits
                    : digits.startsWith("0")
                        ? "+212" + digits.substring(1)
                        : "";
        return normalized.matches("\\+[1-9]\\d{7,14}") ? normalized : null;
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
