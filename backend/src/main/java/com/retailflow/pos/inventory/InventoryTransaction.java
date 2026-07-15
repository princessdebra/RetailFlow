package com.retailflow.pos.inventory;

import com.retailflow.pos.common.entity.ImmutableTenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One immutable row per stock movement. Never updated, never deleted by
 * the application after insert — see {@link com.retailflow.pos.common.entity.ImmutableTenantEntity}.
 * {@code quantityDelta} is signed: positive for stock in, negative for
 * stock out, exactly matching the frontend's convention.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "inventory_transactions")
public class InventoryTransaction extends ImmutableTenantEntity {

    @Column(name = "product_id", nullable = false)
    private String productId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 20)
    private InventoryTransactionType type;

    @Column(name = "quantity_delta", nullable = false)
    private Integer quantityDelta;

    @Enumerated(EnumType.STRING)
    @Column(name = "reason", length = 30)
    private AdjustmentReason reason;

    @Column(name = "note", length = 500)
    private String note;

    @Column(name = "reference")
    private String reference;

    @Column(name = "performed_by", nullable = false)
    private String performedBy;

    @Column(name = "performed_by_name", nullable = false)
    private String performedByName;
}
