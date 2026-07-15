package com.retailflow.pos.inventory;

import com.retailflow.pos.common.entity.TenantEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * The fast-read source of truth for "how much of this product is on hand
 * right now" — one row per product, updated transactionally alongside
 * every {@link InventoryTransaction} insert (see InventoryService). Never
 * read or written on its own without also touching the ledger in the same
 * transaction; the two must never drift apart.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "inventory")
public class Inventory extends TenantEntity {

    @Column(name = "product_id", nullable = false, unique = true)
    private String productId;

    @Column(name = "on_hand", nullable = false)
    private Integer onHand = 0;
}
