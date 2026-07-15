package com.retailflow.pos.sales;

import com.retailflow.pos.common.entity.ImmutableTenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * The header row for a completed checkout. Immutable once created — there
 * is no edit-a-sale operation anywhere in this product, matching
 * {@link com.retailflow.pos.common.entity.ImmutableTenantEntity}'s shape
 * exactly (created_at only, no updatedAt).
 *
 * {@code customerName}/{@code cashierName} are snapshots taken at sale
 * time (V6 migration) — see that migration's comment for why.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "sales")
public class Sale extends ImmutableTenantEntity {

    @Column(name = "receipt_no", nullable = false)
    private String receiptNo;

    /**
     * Client-generated idempotency key for offline-replayed sales (V8). Null for
     * online sales. Unique per business, so a reconnect replay resolves to the
     * already-committed sale instead of ringing it up again.
     */
    @Column(name = "client_ref", length = 64, updatable = false)
    private String clientRef;

    @Column(name = "customer_id")
    private String customerId;

    @Column(name = "customer_name")
    private String customerName;

    @Column(name = "cashier_id", nullable = false)
    private String cashierId;

    @Column(name = "cashier_name", nullable = false)
    private String cashierName;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_discount_type", length = 10)
    private DiscountType orderDiscountType;

    @Column(name = "order_discount_value", precision = 12, scale = 2)
    private BigDecimal orderDiscountValue;

    @Column(name = "tax_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal taxRate;

    @Column(name = "subtotal", nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "discount_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal discountTotal;

    @Column(name = "tax_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal taxTotal;

    @Column(name = "total", nullable = false, precision = 12, scale = 2)
    private BigDecimal total;
}
