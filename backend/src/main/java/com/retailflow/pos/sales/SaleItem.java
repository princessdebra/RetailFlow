package com.retailflow.pos.sales;

import com.retailflow.pos.common.tenant.TenantContext;
import jakarta.persistence.*;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Filter;

/**
 * The one table in this schema with NO timestamp column at all (see V1) —
 * a line item is always reached via its parent {@link Sale}, whose
 * createdAt already answers "when." Rather than force-fit this into
 * {@code BaseEntity}/{@code TenantEntity}/{@code ImmutableEntity}/
 * {@code ImmutableTenantEntity} (none of which fit a no-timestamp shape),
 * the id/business_id/filter usage is written directly here. The
 * {@code tenantFilter} {@code @FilterDef} is defined once on
 * {@link com.retailflow.pos.common.entity.TenantEntity} (Hibernate 6.5
 * rejects redefining the same filter name); this class only *uses* it via
 * {@code @Filter}, which is enough for the scoping condition to apply.
 *
 * {@code productNameSnapshot}/{@code skuSnapshot} preserve what was
 * actually sold even if the product is later renamed or archived.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "sale_items")
@Filter(name = "tenantFilter", condition = "business_id = :businessId")
public class SaleItem {

    @Id
    @Column(name = "id", length = 36, nullable = false, updatable = false)
    private String id;

    @Column(name = "business_id", length = 36, nullable = false, updatable = false)
    private String businessId;

    @Column(name = "sale_id", nullable = false)
    private String saleId;

    @Column(name = "product_id", nullable = false)
    private String productId;

    @Column(name = "product_name_snapshot", nullable = false)
    private String productNameSnapshot;

    @Column(name = "sku_snapshot", nullable = false)
    private String skuSnapshot;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Enumerated(EnumType.STRING)
    @Column(name = "line_discount_type", length = 10)
    private DiscountType lineDiscountType;

    @Column(name = "line_discount_value", precision = 12, scale = 2)
    private BigDecimal lineDiscountValue;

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
