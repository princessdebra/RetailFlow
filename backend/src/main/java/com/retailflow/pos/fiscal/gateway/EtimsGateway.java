package com.retailflow.pos.fiscal.gateway;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.retailflow.pos.fiscal.FiscalProperties;
import com.retailflow.pos.fiscal.FiscalProvider;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * KRA eTIMS signing rail (Kenya). Posts the invoice to the configured eTIMS
 * OSCU/VSCU endpoint and maps the returned control unit fields (SCU ID, CU
 * invoice number, receipt signature) onto our {@link FiscalSignResult}.
 *
 * <p>eTIMS payload/field names vary by device generation, so the exact request
 * body is intentionally the single place to adapt for a given OSCU — everything
 * downstream (persistence, receipt rendering) is device-agnostic. Uses the JDK
 * HTTP client (no extra dependency) and treats any transport/credential problem
 * as an un-signed result, never an exception, so a device outage can't take
 * checkout down.
 */
@Component
public class EtimsGateway implements FiscalGateway {

    private static final Logger log = LoggerFactory.getLogger(EtimsGateway.class);

    private final FiscalProperties properties;
    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public EtimsGateway(FiscalProperties properties, ObjectMapper mapper) {
        this.properties = properties;
        this.mapper = mapper;
    }

    @Override
    public FiscalProvider provider() {
        return FiscalProvider.etims;
    }

    @Override
    public FiscalSignResult sign(FiscalInvoiceRequest request) {
        FiscalProperties.Etims cfg = properties.getEtims();
        if (cfg.getBaseUrl().isBlank() || cfg.getPin().isBlank()) {
            return FiscalSignResult.failed("eTIMS is selected but not configured. Set the eTIMS credentials.");
        }
        try {
            Map<String, Object> body = Map.of(
                "pin", cfg.getPin(),
                "branchId", cfg.getBranchId(),
                "invoiceNo", request.receiptNo(),
                "taxableAmount", request.taxableAmount().toPlainString(),
                "taxAmount", request.taxAmount().toPlainString(),
                "totalAmount", request.total().toPlainString()
            );
            HttpRequest httpRequest = HttpRequest.newBuilder(URI.create(cfg.getBaseUrl()))
                .timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + cfg.getApiKey())
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                .build();

            HttpResponse<String> response = http.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("eTIMS signing failed ({}): {}", response.statusCode(), response.body());
                return FiscalSignResult.failed("eTIMS rejected the invoice (" + response.statusCode() + ").");
            }
            JsonNode json = mapper.readTree(response.body());
            String scuId = json.path("scuId").asText(null);
            String controlCode = json.path("cuInvoiceNo").asText(json.path("controlCode").asText(null));
            String signature = json.path("receiptSignature").asText(json.path("signature").asText(null));
            String qrUrl = json.path("qrUrl").asText(json.path("verificationUrl").asText(null));
            if (controlCode == null) {
                return FiscalSignResult.failed("eTIMS returned no control code.");
            }
            return new FiscalSignResult(true, controlCode, scuId, signature, qrUrl, Instant.now(), null);
        } catch (Exception e) {
            log.error("eTIMS signing error", e);
            return FiscalSignResult.failed("Could not reach eTIMS. The sale is recorded and can be re-signed.");
        }
    }
}
