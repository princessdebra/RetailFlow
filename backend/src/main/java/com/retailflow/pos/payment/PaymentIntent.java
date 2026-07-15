package com.retailflow.pos.payment;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A mobile-money STK/collect prompt and its outcome. Created before the sale,
 * mutates through its own {@link PaymentIntentStatus} lifecycle, and is
 * consumed (via {@link #saleId}) by exactly one completed sale — so a
 * confirmed prompt can't be replayed against a second cart.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "payment_intents")
public class PaymentIntent extends TenantEntity {

    @Enumerated(EnumType.STRING)
    @Column(name = "provider", nullable = false, length = 20)
    private PaymentProvider provider;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PaymentIntentStatus status = PaymentIntentStatus.pending;

    @Column(name = "phone", nullable = false, length = 20)
    private String phone;

    @Column(name = "amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    /** Provider correlation id (Daraja CheckoutRequestID / Paystack reference). */
    @Column(name = "provider_ref", length = 64)
    private String providerRef;

    /** Confirmation code shown back to the customer (M-Pesa receipt number). */
    @Column(name = "receipt", length = 64)
    private String receipt;

    @Column(name = "failure_reason", length = 255)
    private String failureReason;

    /** Set when a completed sale consumes this intent; null while unspent. */
    @Column(name = "sale_id", length = 36)
    private String saleId;

    /** Simulator only: the instant a pending prompt auto-confirms. */
    @Column(name = "confirm_after")
    private Instant confirmAfter;

    public boolean isConfirmed() {
        return status == PaymentIntentStatus.confirmed;
    }

    public boolean isConsumed() {
        return saleId != null;
    }
}
