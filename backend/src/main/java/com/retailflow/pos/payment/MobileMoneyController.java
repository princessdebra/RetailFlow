package com.retailflow.pos.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.retailflow.pos.payment.dto.InitiatePaymentRequest;
import com.retailflow.pos.payment.dto.PaymentIntentDto;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Mobile-money authorization endpoints. {@code initiate} and status are
 * tenant-scoped (bearer token, TenantContext); the provider callback is
 * deliberately public — the rail has no JWT — and is instead trusted only by
 * correlation id (and, in production, would additionally verify the provider's
 * signature/source IP at the edge).
 */
@RestController
@RequestMapping("/api/v1/payments/mobile")
@RequiredArgsConstructor
public class MobileMoneyController {

    private final MobileMoneyService mobileMoneyService;

    @PostMapping("/initiate")
    public ResponseEntity<PaymentIntentDto> initiate(@Valid @RequestBody InitiatePaymentRequest request) {
        return ResponseEntity.ok(mobileMoneyService.initiate(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaymentIntentDto> status(@PathVariable String id) {
        return ResponseEntity.ok(mobileMoneyService.getStatus(id));
    }

    @PostMapping("/callback/mpesa")
    public ResponseEntity<Void> mpesaCallback(@RequestBody JsonNode payload) {
        mobileMoneyService.handleMpesaCallback(payload);
        return ResponseEntity.ok().build();
    }
}
