package com.retailflow.pos.supplier;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Status flow draft -> sent -> received -> closed, enforced in PurchaseOrderService, not the DB. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "purchase_orders")
public class PurchaseOrder extends TenantEntity {

    @Column(name = "supplier_id", nullable = false)
    private String supplierId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PurchaseOrderStatus status = PurchaseOrderStatus.draft;

    @Column(name = "notes", length = 1000)
    private String notes;
}
