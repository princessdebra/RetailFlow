package com.retailflow.pos.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.retailflow.pos.common.exception.ApiException;
import com.retailflow.pos.common.tenant.TenantContext;
import com.retailflow.pos.payment.dto.InitiatePaymentRequest;
import com.retailflow.pos.payment.dto.PaymentIntentDto;
import com.retailflow.pos.payment.gateway.MobileMoneyGateway;
import com.retailflow.pos.payment.gateway.StkPushRequest;
import com.retailflow.pos.payment.gateway.StkPushResult;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Orchestrates the mobile-money authorization lifecycle that sits between
 * "cashier picked M-Pesa" and "sale completes":
 *
 * <ol>
 *   <li>{@link #initiate} opens a {@link PaymentIntent} and pushes an STK
 *       prompt through the configured {@link MobileMoneyGateway}.</li>
 *   <li>The customer approves on their phone; the provider's webhook hits
 *       {@link #handleMpesaCallback} (the simulator uses a timer resolved in
 *       {@link #getStatus}) which flips the intent to confirmed/failed.</li>
 *   <li>The screen polls {@link #getStatus} until confirmed.</li>
 *   <li>{@link #consumeForSale}, called inside the checkout transaction, is
 *       the anti-fraud gate: a mobile tender only counts if it names a
 *       confirmed, unspent intent for the right amount — which it then stamps
 *       as spent so it can never back a second sale.</li>
 * </ol>
 */
@Service
public class MobileMoneyService {

    private static final Logger log = LoggerFactory.getLogger(MobileMoneyService.class);

    /** A confirmed intent older than this can no longer be spent on a sale. */
    private static final long CONFIRMED_TTL_MINUTES = 30;

    private final PaymentIntentRepository intents;
    private final MobileMoneyProperties properties;
    private final Map<PaymentProvider, MobileMoneyGateway> gateways;

    public MobileMoneyService(
        PaymentIntentRepository intents,
        MobileMoneyProperties properties,
        List<MobileMoneyGateway> gatewayBeans
    ) {
        this.intents = intents;
        this.properties = properties;
        this.gateways = gatewayBeans.stream()
            .collect(Collectors.toMap(MobileMoneyGateway::provider, Function.identity()));
    }

    @Transactional
    public PaymentIntentDto initiate(InitiatePaymentRequest request) {
        PaymentProvider provider = properties.getProvider();
        MobileMoneyGateway gateway = gateways.get(provider);
        if (gateway == null) {
            throw ApiException.unprocessable("Mobile money provider '" + provider + "' is not available.");
        }

        PaymentIntent intent = new PaymentIntent();
        intent.setBusinessId(TenantContext.getBusinessId());
        intent.setProvider(provider);
        intent.setStatus(PaymentIntentStatus.pending);
        intent.setPhone(request.getPhone().trim());
        intent.setAmount(request.getAmount());
        intent = intents.save(intent);

        StkPushResult result = gateway.push(new StkPushRequest(
            intent.getId(),
            intent.getBusinessId(),
            intent.getAmount(),
            intent.getPhone(),
            intent.getId(),
            "Sale payment"
        ));

        if (!result.accepted()) {
            intent.setStatus(PaymentIntentStatus.failed);
            intent.setFailureReason(result.message());
        } else {
            intent.setProviderRef(result.providerRef());
            if (provider == PaymentProvider.simulated) {
                intent.setConfirmAfter(Instant.now().plusSeconds(properties.getSimulatedConfirmSeconds()));
            }
        }
        return toDto(intents.save(intent));
    }

    @Transactional
    public PaymentIntentDto getStatus(String intentId) {
        PaymentIntent intent = loadOwned(intentId);
        return toDto(resolveIfDue(intent));
    }

    /**
     * Consume a confirmed intent as part of a sale. Runs in the CALLER's
     * transaction (the checkout) so a failed sale rolls the "spent" stamp back
     * with everything else. Throws — aborting checkout — unless the intent is
     * confirmed, unspent, still fresh, and covers the tendered amount.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void consumeForSale(String intentId, BigDecimal tenderAmount, String saleId) {
        PaymentIntent intent = intents.findById(intentId)
            .filter(i -> i.getBusinessId().equals(TenantContext.getBusinessId()))
            .orElseThrow(() -> ApiException.unprocessable("Mobile-money payment not found for this sale."));

        intent = resolveIfDue(intent);

        if (!intent.isConfirmed()) {
            throw ApiException.unprocessable("The mobile-money payment hasn't been confirmed yet.");
        }
        if (intent.isConsumed()) {
            throw ApiException.conflict("That mobile-money payment was already applied to another sale.");
        }
        if (intent.getCreatedAt().isBefore(Instant.now().minusSeconds(CONFIRMED_TTL_MINUTES * 60))) {
            throw ApiException.unprocessable("The mobile-money payment has expired — take a fresh one.");
        }
        if (intent.getAmount().compareTo(tenderAmount) < 0) {
            throw ApiException.unprocessable("The confirmed mobile-money amount is less than the tender.");
        }
        intent.setSaleId(saleId);
        intents.save(intent);
    }

    /** Daraja posts the STK result here — unauthenticated, correlated by CheckoutRequestID. */
    @Transactional
    public void handleMpesaCallback(JsonNode payload) {
        JsonNode stk = payload.path("Body").path("stkCallback");
        String checkoutRequestId = stk.path("CheckoutRequestID").asText(null);
        if (checkoutRequestId == null) {
            log.warn("M-Pesa callback with no CheckoutRequestID: {}", payload);
            return;
        }
        Optional<PaymentIntent> found = intents.findByProviderRef(checkoutRequestId);
        if (found.isEmpty()) {
            log.warn("M-Pesa callback for unknown CheckoutRequestID {}", checkoutRequestId);
            return;
        }
        PaymentIntent intent = found.get();
        if (intent.getStatus() != PaymentIntentStatus.pending) {
            return; // already resolved — ignore duplicate callbacks
        }
        int resultCode = stk.path("ResultCode").asInt(-1);
        if (resultCode == 0) {
            intent.setStatus(PaymentIntentStatus.confirmed);
            intent.setReceipt(extractReceipt(stk));
        } else {
            intent.setStatus(PaymentIntentStatus.failed);
            intent.setFailureReason(stk.path("ResultDesc").asText("Payment was not completed."));
        }
        intents.save(intent);
    }

    /** The simulator's confirmation: a pending prompt whose timer has elapsed. */
    private PaymentIntent resolveIfDue(PaymentIntent intent) {
        if (intent.getStatus() == PaymentIntentStatus.pending
            && intent.getConfirmAfter() != null
            && !Instant.now().isBefore(intent.getConfirmAfter())) {
            intent.setStatus(PaymentIntentStatus.confirmed);
            intent.setReceipt("SIM" + intent.getId().substring(0, 8).toUpperCase());
            return intents.save(intent);
        }
        return intent;
    }

    private PaymentIntent loadOwned(String intentId) {
        return intents.findById(intentId)
            .filter(i -> i.getBusinessId().equals(TenantContext.getBusinessId()))
            .orElseThrow(() -> ApiException.notFound("Payment not found."));
    }

    private String extractReceipt(JsonNode stk) {
        for (JsonNode item : stk.path("CallbackMetadata").path("Item")) {
            if ("MpesaReceiptNumber".equals(item.path("Name").asText())) {
                return item.path("Value").asText(null);
            }
        }
        return null;
    }

    private PaymentIntentDto toDto(PaymentIntent intent) {
        PaymentIntentDto dto = new PaymentIntentDto();
        dto.setId(intent.getId());
        dto.setStatus(intent.getStatus().name());
        dto.setProvider(intent.getProvider().name());
        dto.setAmount(intent.getAmount());
        dto.setPhone(intent.getPhone());
        dto.setReceipt(intent.getReceipt());
        dto.setFailureReason(intent.getFailureReason());
        dto.setCreatedAt(intent.getCreatedAt() != null ? intent.getCreatedAt().toString() : null);
        return dto;
    }
}
