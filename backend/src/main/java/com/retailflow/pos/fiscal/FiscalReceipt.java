package com.retailflow.pos.fiscal;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * The tax-authority signature attached to one sale. Mutable (a failed signing
 * can be retried), one row per sale.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "fiscal_receipts")
public class FiscalReceipt extends TenantEntity {

    @Column(name = "sale_id", nullable = false, updatable = false)
    private String saleId;

    @Enumerated(EnumType.STRING)
    @Column(name = "provider", nullable = false, length = 20)
    private FiscalProvider provider;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private FiscalStatus status;

    /** Authority control number (eTIMS CU Invoice No / FIRS IRN). */
    @Column(name = "control_code", length = 120)
    private String controlCode;

    /** Signing control-unit id (eTIMS SCU ID). */
    @Column(name = "scu_id", length = 64)
    private String scuId;

    @Column(name = "signature", length = 255)
    private String signature;

    /** URL encoded into the receipt QR for public verification. */
    @Column(name = "qr_url", length = 512)
    private String qrUrl;

    @Column(name = "signed_at")
    private Instant signedAt;

    @Column(name = "failure_reason", length = 255)
    private String failureReason;
}
