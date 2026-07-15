package com.retailflow.pos.supplier.dto;

import com.retailflow.pos.supplier.PurchaseOrderStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateStatusRequest {

    @NotNull(message = "Pick a status")
    private PurchaseOrderStatus status;
}
