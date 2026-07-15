package com.retailflow.pos.payment.gateway;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.retailflow.pos.payment.MobileMoneyProperties;
import com.retailflow.pos.payment.PaymentProvider;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Safaricom Daraja "Lipa Na M-Pesa Online" (STK Push) rail for Kenya.
 *
 * <p>Two calls per prompt: an OAuth token fetch (Basic auth with the app's
 * consumer key/secret) then the STK push itself. Daraja only <em>acknowledges</em>
 * the push synchronously here; the customer's PIN entry result is delivered
 * asynchronously to {@code callbackUrl} and handled by {@code MobileMoneyService}.
 *
 * <p>Uses the JDK HTTP client so it pulls in no extra dependency. Any transport
 * or credential problem is caught and surfaced as a rejected result rather than
 * thrown — a broken rail must not 500 the checkout screen.
 */
@Component
public class DarajaGateway implements MobileMoneyGateway {

    private static final Logger log = LoggerFactory.getLogger(DarajaGateway.class);
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final MobileMoneyProperties properties;
    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public DarajaGateway(MobileMoneyProperties properties, ObjectMapper mapper) {
        this.properties = properties;
        this.mapper = mapper;
    }

    @Override
    public PaymentProvider provider() {
        return PaymentProvider.mpesa;
    }

    @Override
    public StkPushResult push(StkPushRequest request) {
        MobileMoneyProperties.Mpesa cfg = properties.getMpesa();
        if (cfg.getConsumerKey().isBlank() || cfg.getShortcode().isBlank() || cfg.getPasskey().isBlank()) {
            return StkPushResult.rejected("M-Pesa is selected but not configured. Set the Daraja credentials.");
        }
        try {
            String token = fetchToken(cfg);
            if (token == null) {
                return StkPushResult.rejected("Could not authenticate with M-Pesa.");
            }
            String timestamp = LocalDateTime.now().format(TS);
            String password = Base64.getEncoder().encodeToString(
                (cfg.getShortcode() + cfg.getPasskey() + timestamp).getBytes(StandardCharsets.UTF_8)
            );
            String phone = normalizePhone(request.phone());

            Map<String, Object> body = Map.ofEntries(
                Map.entry("BusinessShortCode", cfg.getShortcode()),
                Map.entry("Password", password),
                Map.entry("Timestamp", timestamp),
                Map.entry("TransactionType", "CustomerPayBillOnline"),
                // M-Pesa amounts are whole shillings.
                Map.entry("Amount", request.amount().setScale(0, java.math.RoundingMode.HALF_UP).toPlainString()),
                Map.entry("PartyA", phone),
                Map.entry("PartyB", cfg.getShortcode()),
                Map.entry("PhoneNumber", phone),
                Map.entry("CallBackURL", cfg.getCallbackUrl()),
                Map.entry("AccountReference", truncate(request.accountRef(), 12)),
                Map.entry("TransactionDesc", truncate(request.description(), 13))
            );

            HttpRequest httpRequest = HttpRequest.newBuilder(URI.create(cfg.getBaseUrl() + "/mpesa/stkpush/v1/processrequest"))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();

            HttpResponse<String> response = http.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            JsonNode json = mapper.readTree(response.body());
            String responseCode = json.path("ResponseCode").asText(null);
            if (response.statusCode() == 200 && "0".equals(responseCode)) {
                return StkPushResult.accepted(json.path("CheckoutRequestID").asText());
            }
            String message = json.path("errorMessage").asText(json.path("ResponseDescription").asText("M-Pesa declined the request."));
            log.warn("Daraja STK push rejected ({}): {}", response.statusCode(), message);
            return StkPushResult.rejected(message);
        } catch (Exception e) {
            log.error("Daraja STK push failed", e);
            return StkPushResult.rejected("Could not reach M-Pesa. Try again.");
        }
    }

    private String fetchToken(MobileMoneyProperties.Mpesa cfg) throws Exception {
        String basic = Base64.getEncoder().encodeToString(
            (cfg.getConsumerKey() + ":" + cfg.getConsumerSecret()).getBytes(StandardCharsets.UTF_8)
        );
        HttpRequest request = HttpRequest.newBuilder(
                URI.create(cfg.getBaseUrl() + "/oauth/v1/generate?grant_type=client_credentials"))
            .timeout(Duration.ofSeconds(15))
            .header("Authorization", "Basic " + basic)
            .GET()
            .build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            log.warn("Daraja token fetch failed ({}): {}", response.statusCode(), response.body());
            return null;
        }
        return mapper.readTree(response.body()).path("access_token").asText(null);
    }

    /** 07XXXXXXXX / +2547XXXXXXXX / 2547XXXXXXXX → 2547XXXXXXXX. */
    static String normalizePhone(String raw) {
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.startsWith("0")) {
            return "254" + digits.substring(1);
        }
        if (digits.startsWith("254")) {
            return digits;
        }
        if (digits.length() == 9) {
            return "254" + digits;
        }
        return digits;
    }

    private static String truncate(String s, int max) {
        if (s == null) {
            return "";
        }
        return s.length() <= max ? s : s.substring(0, max);
    }
}
