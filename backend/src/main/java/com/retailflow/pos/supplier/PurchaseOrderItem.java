package com.retailflow.pos.supplier;

import com.retailflow.pos.common.tenant.TenantContext;
import jakarta.persistence.*;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Filter;

/**
 * No timestamp column (V1) — same pattern as SaleItem; filter used directly here.
 * The {@code tenantFilter} {@code @FilterDef} is defined once on
 * {@link com.retailflow.pos.common.entity.TenantEntity}; this entity only uses it.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "purchase_order_items")
@Filter(name = "tenantFilter", condition = "business_id = :businessId")
public class PurchaseOrderItem {

    @Id
    @Column(name = "id", length = 36, nullable = false, updatable = false)
    private String id;

    @Column(name = "business_id", length = 36, nullable = false, updatable = false)
    private String businessId;

    @Column(name = "purchase_order_id", nullable = false)
    private String purchaseOrderId;

    @Column(name = "product_id", nullable = false)
    private String productId;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "unit_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitCost;

    @Column(name = "received_quantity", nullable = false)
    private Integer receivedQuantity = 0;

    @PrePersist
    protected void ensureIds() {
        if (id == null) {
            id = java.util.UUID.randomUUID().toString();
        }
        if (businessId == null) {
            businessId = TenantContext.getBusinessId();
        }
    }
}
