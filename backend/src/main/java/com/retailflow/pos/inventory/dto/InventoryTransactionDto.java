package com.retailflow.pos.inventory.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Matches the frontend's {@code InventoryTransaction} type. Note:
 * {@code performedBy} here is the denormalized DISPLAY NAME, not a user
 * id — matching the frontend's own comment on that field
 * ("user name, denormalized for display"). The entity's raw user-id column
 * ({@code performed_by}) isn't exposed in this DTO at all, since nothing
 * on the frontend needs it.
 */
@Getter
@Setter
@NoArgsConstructor
public class InventoryTransactionDto {
    private String id;
    private String businessId;
    private String productId;
    private String type;
    private Integer quantityDelta;
    private String reason;
    private String note;
    private String reference;
    private String performedBy;
    private String createdAt;
}
